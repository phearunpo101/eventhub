from datetime import date
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User
from app.schemas.organizer import (
    EventAttendeeEntry,
    OrganizerDashboardResponse,
    OrganizerEventMetrics,
)
from app.services.event_service import get_event_or_404


def get_organizer_dashboard(db: Session, organizer: User) -> OrganizerDashboardResponse:
    events = db.scalars(
        select(Event)
        .where(Event.organizer_id == organizer.id)
        .order_by(Event.date.asc(), Event.start_time.asc())
    ).all()

    event_ids = [event.id for event in events]
    booking_counts: dict[int, int] = {}
    if event_ids:
        rows = db.execute(
            select(Booking.event_id, func.count(Booking.id))
            .where(
                Booking.event_id.in_(event_ids),
                Booking.status == BookingStatus.CONFIRMED,
            )
            .group_by(Booking.event_id)
        ).all()
        booking_counts = {event_id: count for event_id, count in rows}

    today = date.today()
    upcoming_events = 0
    total_confirmed_bookings = 0
    total_revenue = Decimal("0.00")
    total_capacity = 0
    event_metrics: list[OrganizerEventMetrics] = []

    for event in events:
        if event.date >= today:
            upcoming_events += 1

        booked = booking_counts.get(event.id, 0)
        available = max(event.capacity - booked, 0)
        revenue = (event.price * booked).quantize(Decimal("0.01"))
        occupancy = round((booked / event.capacity) * 100, 1) if event.capacity > 0 else 0.0

        total_confirmed_bookings += booked
        total_revenue += revenue
        total_capacity += event.capacity

        event_metrics.append(
            OrganizerEventMetrics(
                id=event.id,
                title=event.title,
                category=event.category,
                location=event.location,
                date=event.date,
                capacity=event.capacity,
                price=event.price,
                booked_count=booked,
                available_seats=available,
                revenue=revenue,
                occupancy_rate=occupancy,
            )
        )

    average_occupancy = (
        round((total_confirmed_bookings / total_capacity) * 100, 1) if total_capacity > 0 else 0.0
    )

    return OrganizerDashboardResponse(
        total_events=len(events),
        upcoming_events=upcoming_events,
        total_confirmed_bookings=total_confirmed_bookings,
        total_revenue=total_revenue.quantize(Decimal("0.01")),
        average_occupancy_rate=average_occupancy,
        events=event_metrics,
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

    return [
        EventAttendeeEntry(
            booking_id=booking.id,
            attendee_id=booking.user_id,
            attendee_name=booking.user.name if booking.user else "Unknown",
            attendee_email=booking.user.email if booking.user else "",
            status=booking.status,
            booking_date=booking.booking_date,
        )
        for booking in bookings
    ]
