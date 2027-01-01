from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event, EventStatus
from app.models.review import Review
from app.models.user import User, UserRole
from app.models.waitlist import WaitlistEntry
from app.schemas.organizer import (
    CategoryBreakdownItem,
    EventAttendeeEntry,
    OrganizerDashboardResponse,
    OrganizerEventMetrics,
    PublicOrganizerProfile,
    WaitlistAttendeeEntry,
)
from app.services.event_service import (
    _confirmed_booking_counts,
    _event_rating_stats,
    get_event_or_404,
    serialize_event,
)


def get_organizer_dashboard(db: Session, organizer: User) -> OrganizerDashboardResponse:
    events = db.scalars(
        select(Event)
        .where(Event.organizer_id == organizer.id)
        .order_by(Event.date.asc(), Event.start_time.asc())
    ).all()

    event_ids = [event.id for event in events]
    booking_counts: dict[int, int] = {}
    revenue_totals: dict[int, Decimal] = {}
    checked_in_counts: dict[int, int] = {}
    waitlist_counts: dict[int, int] = {}
    rating_stats: dict[int, tuple[float, int]] = {}

    if event_ids:
        booked_rows = db.execute(
            select(
                Booking.event_id,
                func.coalesce(func.sum(Booking.quantity), 0),
                func.coalesce(func.sum(Booking.total_paid), Decimal("0.00")),
            )
            .where(
                Booking.event_id.in_(event_ids),
                Booking.status == BookingStatus.CONFIRMED,
            )
            .group_by(Booking.event_id)
        ).all()
        booking_counts = {event_id: int(count or 0) for event_id, count, _ in booked_rows}
        revenue_totals = {
            event_id: Decimal(rev or 0).quantize(Decimal("0.01"))
            for event_id, _, rev in booked_rows
        }

        checkin_rows = db.execute(
            select(Booking.event_id, func.coalesce(func.sum(Booking.quantity), 0))
            .where(
                Booking.event_id.in_(event_ids),
                Booking.status == BookingStatus.CONFIRMED,
                Booking.checked_in_at.is_not(None),
            )
            .group_by(Booking.event_id)
        ).all()
        checked_in_counts = {event_id: int(count or 0) for event_id, count in checkin_rows}

        wl_rows = db.execute(
            select(WaitlistEntry.event_id, func.count(WaitlistEntry.id))
            .where(WaitlistEntry.event_id.in_(event_ids))
            .group_by(WaitlistEntry.event_id)
        ).all()
        waitlist_counts = {event_id: int(count or 0) for event_id, count in wl_rows}

        review_rows = db.execute(
            select(Review.event_id, func.avg(Review.rating), func.count(Review.id))
            .where(Review.event_id.in_(event_ids))
            .group_by(Review.event_id)
        ).all()
        rating_stats = {
            event_id: (float(avg_val), int(cnt))
            for event_id, avg_val, cnt in review_rows
            if avg_val is not None
        }

    today = date.today()
    upcoming_events = 0
    total_confirmed_bookings = 0
    total_checked_in = 0
    total_waitlisted = 0
    total_revenue = Decimal("0.00")
    total_capacity = 0
    rating_weighted_sum = 0.0
    total_review_count = 0

    category_map: dict[str, dict[str, object]] = {}
    event_metrics: list[OrganizerEventMetrics] = []

    for event in events:
        if event.date >= today:
            upcoming_events += 1

        booked = booking_counts.get(event.id, 0)
        checked_in = checked_in_counts.get(event.id, 0)
        waitlisted = waitlist_counts.get(event.id, 0)
        available = max(event.capacity - booked, 0)
        revenue = revenue_totals.get(event.id, Decimal("0.00"))
        occupancy = round((booked / event.capacity) * 100, 1) if event.capacity > 0 else 0.0

        event_avg_rating: float | None = None
        if event.id in rating_stats:
            avg_val, cnt = rating_stats[event.id]
            event_avg_rating = round(avg_val, 1)
            rating_weighted_sum += avg_val * cnt
            total_review_count += cnt

        total_confirmed_bookings += booked
        total_checked_in += checked_in
        total_waitlisted += waitlisted
        total_revenue += revenue
        total_capacity += event.capacity

        cat_bucket = category_map.setdefault(
            event.category,
            {"event_count": 0, "confirmed_bookings": 0, "revenue": Decimal("0.00")},
        )
        cat_bucket["event_count"] = int(cat_bucket["event_count"]) + 1
        cat_bucket["confirmed_bookings"] = int(cat_bucket["confirmed_bookings"]) + booked
        cat_bucket["revenue"] = Decimal(cat_bucket["revenue"]) + revenue

        event_metrics.append(
            OrganizerEventMetrics(
                id=event.id,
                title=event.title,
                category=event.category,
                location=event.location,
                date=event.date,
                status=event.status,
                capacity=event.capacity,
                price=event.price,
                booked_count=booked,
                checked_in_count=checked_in,
                waitlist_count=waitlisted,
                available_seats=available,
                revenue=revenue,
                occupancy_rate=occupancy,
                average_rating=event_avg_rating,
            )
        )

    average_occupancy = (
        round((total_confirmed_bookings / total_capacity) * 100, 1) if total_capacity > 0 else 0.0
    )
    check_in_rate = (
        round((total_checked_in / total_confirmed_bookings) * 100, 1)
        if total_confirmed_bookings > 0
        else 0.0
    )
    overall_avg_rating = (
        round(rating_weighted_sum / total_review_count, 1) if total_review_count > 0 else None
    )

    category_breakdown = [
        CategoryBreakdownItem(
            category=cat,
            event_count=int(vals["event_count"]),
            confirmed_bookings=int(vals["confirmed_bookings"]),
            revenue=Decimal(vals["revenue"]).quantize(Decimal("0.01")),
        )
        for cat, vals in sorted(
            category_map.items(),
            key=lambda kv: (-int(kv[1]["confirmed_bookings"]), kv[0]),
        )
    ]

    return OrganizerDashboardResponse(
        total_events=len(events),
        upcoming_events=upcoming_events,
        total_confirmed_bookings=total_confirmed_bookings,
        total_checked_in=total_checked_in,
        check_in_rate=check_in_rate,
        total_waitlisted=total_waitlisted,
        total_revenue=total_revenue.quantize(Decimal("0.01")),
        average_occupancy_rate=average_occupancy,
        average_rating=overall_avg_rating,
        category_breakdown=category_breakdown,
        events=event_metrics,
    )


def _serialize_attendee_entry(booking: Booking) -> EventAttendeeEntry:
    return EventAttendeeEntry(
        booking_id=booking.id,
        attendee_id=booking.user_id,
        attendee_name=booking.user.name if booking.user else "Unknown",
        attendee_email=booking.user.email if booking.user else "",
        quantity=booking.quantity,
        ticket_code=booking.ticket_code,
        status=booking.status,
        booking_date=booking.booking_date,
        checked_in_at=booking.checked_in_at,
    )


def list_event_attendees(
    db: Session,
    event_id: int,
    organizer: User,
    status_filter: BookingStatus | None = None,
) -> list[EventAttendeeEntry]:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view attendees for this event.",
        )

    stmt = (
        select(Booking)
        .options(joinedload(Booking.user))
        .where(Booking.event_id == event.id)
    )
    if status_filter is not None:
        stmt = stmt.where(Booking.status == status_filter)

    bookings = db.scalars(stmt.order_by(Booking.booking_date.desc(), Booking.id.desc())).all()
    return [_serialize_attendee_entry(booking) for booking in bookings]


def toggle_attendee_checkin(
    db: Session,
    event_id: int,
    booking_id: int,
    organizer: User,
) -> EventAttendeeEntry:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to manage check-in for this event.",
        )

    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.user))
        .where(Booking.id == booking_id, Booking.event_id == event.id)
    )
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found for this event.",
        )
    if booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only confirmed bookings can be checked in.",
        )

    booking.checked_in_at = (
        None if booking.checked_in_at is not None else datetime.now(timezone.utc)
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return _serialize_attendee_entry(booking)


def checkin_by_ticket_code(
    db: Session,
    event_id: int,
    ticket_code: str,
    organizer: User,
) -> EventAttendeeEntry:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to manage check-in for this event.",
        )

    cleaned = ticket_code.strip().upper()
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.user))
        .where(
            Booking.event_id == event.id,
            func.upper(Booking.ticket_code) == cleaned,
        )
    )
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No ticket found with code '{cleaned}' for this event.",
        )
    if booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This ticket belongs to a cancelled booking.",
        )
    if booking.checked_in_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ticket '{cleaned}' is already checked in.",
        )

    booking.checked_in_at = datetime.now(timezone.utc)
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return _serialize_attendee_entry(booking)


def list_event_waitlist(
    db: Session,
    event_id: int,
    organizer: User,
) -> list[WaitlistAttendeeEntry]:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view the waitlist for this event.",
        )

    entries = db.scalars(
        select(WaitlistEntry)
        .options(joinedload(WaitlistEntry.user))
        .where(WaitlistEntry.event_id == event.id)
        .order_by(WaitlistEntry.created_at.asc(), WaitlistEntry.id.asc())
    ).all()

    return [
        WaitlistAttendeeEntry(
            id=entry.id,
            position=idx + 1,
            user_id=entry.user_id,
            attendee_name=entry.user.name if entry.user else "Unknown",
            attendee_email=entry.user.email if entry.user else "",
            joined_at=entry.created_at,
        )
        for idx, entry in enumerate(entries)
    ]


def get_public_organizer_profile(db: Session, organizer_id: int) -> PublicOrganizerProfile:
    organizer = db.get(User, organizer_id)
    if not organizer or organizer.role != UserRole.ORGANIZER:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organizer not found.",
        )

    events = db.scalars(
        select(Event)
        .options(joinedload(Event.organizer))
        .where(
            Event.organizer_id == organizer.id,
            Event.status == EventStatus.PUBLISHED,
        )
        .order_by(Event.date.asc(), Event.start_time.asc())
    ).all()

    event_ids = [event.id for event in events]
    counts = _confirmed_booking_counts(db, event_ids)
    ratings = _event_rating_stats(db, event_ids)

    total_reviews = 0
    weighted_sum = 0.0
    serialized_events = []
    for event in events:
        avg_val, review_cnt = ratings.get(event.id, (None, 0))
        if avg_val is not None and review_cnt > 0:
            weighted_sum += avg_val * review_cnt
            total_reviews += review_cnt
        serialized_events.append(
            serialize_event(
                event,
                counts.get(event.id, 0),
                average_rating=avg_val,
                review_count=review_cnt,
            )
        )

    overall_avg = round(weighted_sum / total_reviews, 1) if total_reviews > 0 else None

    return PublicOrganizerProfile(
        id=organizer.id,
        name=organizer.name,
        joined_at=organizer.created_at,
        published_events_count=len(serialized_events),
        total_reviews=total_reviews,
        average_rating=overall_avg,
        events=serialized_events,
    )
