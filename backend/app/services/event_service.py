from datetime import date, timedelta
import math

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event, EventStatus
from app.models.review import Review
from app.models.user import User
from app.schemas.event import (
    EventCreate,
    EventResponse,
    EventUpdate,
    OrganizerSummary,
    PaginatedEventsResponse,
)


def _confirmed_booking_counts(db: Session, event_ids: list[int]) -> dict[int, int]:
    if not event_ids:
        return {}
    rows = db.execute(
        select(Booking.event_id, func.coalesce(func.sum(Booking.quantity), 0))
        .where(
            Booking.event_id.in_(event_ids),
            Booking.status == BookingStatus.CONFIRMED,
        )
        .group_by(Booking.event_id)
    ).all()
    return {event_id: int(count or 0) for event_id, count in rows}


def _event_rating_stats(db: Session, event_ids: list[int]) -> dict[int, tuple[float | None, int]]:
    if not event_ids:
        return {}
    rows = db.execute(
        select(Review.event_id, func.avg(Review.rating), func.count(Review.id))
        .where(Review.event_id.in_(event_ids))
        .group_by(Review.event_id)
    ).all()
    return {
        event_id: (round(float(avg_val), 1) if avg_val is not None else None, int(cnt or 0))
        for event_id, avg_val, cnt in rows
    }


def serialize_event(
    event: Event,
    booked_count: int,
    average_rating: float | None = None,
    review_count: int = 0,
) -> EventResponse:
    available = max(event.capacity - booked_count, 0)
    return EventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        category=event.category,
        location=event.location,
        date=event.date,
        start_time=event.start_time,
        end_time=event.end_time,
        capacity=event.capacity,
        price=event.price,
        image_url=event.image_url,
        status=event.status,
        organizer_id=event.organizer_id,
        organizer=OrganizerSummary.model_validate(event.organizer) if event.organizer else None,
        booked_count=booked_count,
        available_seats=available,
        average_rating=average_rating,
        review_count=review_count,
        created_at=event.created_at,
    )


def list_events(
    db: Session,
    search: str | None = None,
    category: str | None = None,
    location: str | None = None,
    organizer_id: int | None = None,
    upcoming_only: bool = False,
    free_only: bool = False,
    date_from: date | None = None,
    date_to: date | None = None,
    event_status: EventStatus | None = None,
    sort_by: str = "date_asc",
    page: int = 1,
    limit: int = 9,
) -> PaginatedEventsResponse:
    stmt = select(Event).options(joinedload(Event.organizer))
    count_stmt = select(func.count(Event.id))

    filters = []
    if search and search.strip():
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                Event.title.ilike(term),
                Event.category.ilike(term),
                Event.location.ilike(term),
                Event.description.ilike(term),
            )
        )
    if category and category.strip() and category.strip().lower() != "all":
        filters.append(func.lower(Event.category) == category.strip().lower())
    if location and location.strip():
        filters.append(Event.location.ilike(f"%{location.strip()}%"))
    if organizer_id is not None:
        filters.append(Event.organizer_id == organizer_id)
    if upcoming_only:
        filters.append(Event.date >= date.today())
    if free_only:
        filters.append(Event.price == 0)
    if date_from is not None:
        filters.append(Event.date >= date_from)
    if date_to is not None:
        filters.append(Event.date <= date_to)
    if event_status is not None:
        filters.append(Event.status == event_status)
    elif organizer_id is None:
        filters.append(Event.status == EventStatus.PUBLISHED)

    if filters:
        stmt = stmt.where(*filters)
        count_stmt = count_stmt.where(*filters)

    total = db.scalar(count_stmt) or 0
    pages = max(math.ceil(total / limit), 1)
    offset = (page - 1) * limit

    order_clauses = {
        "date_asc": (Event.date.asc(), Event.start_time.asc()),
        "date_desc": (Event.date.desc(), Event.start_time.desc()),
        "price_asc": (Event.price.asc(), Event.date.asc()),
        "price_desc": (Event.price.desc(), Event.date.asc()),
        "newest": (Event.created_at.desc(), Event.id.desc()),
    }.get(sort_by, (Event.date.asc(), Event.start_time.asc()))

    events = db.scalars(stmt.order_by(*order_clauses).offset(offset).limit(limit)).all()

    event_ids = [e.id for e in events]
    counts = _confirmed_booking_counts(db, event_ids)
    ratings = _event_rating_stats(db, event_ids)
    items = [
        serialize_event(
            e,
            counts.get(e.id, 0),
            average_rating=ratings.get(e.id, (None, 0))[0],
            review_count=ratings.get(e.id, (None, 0))[1],
        )
        for e in events
    ]

    return PaginatedEventsResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


def get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.scalar(
        select(Event).options(joinedload(Event.organizer)).where(Event.id == event_id)
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event


def get_event_detail(db: Session, event_id: int) -> EventResponse:
    event = get_event_or_404(db, event_id)
    counts = _confirmed_booking_counts(db, [event.id])
    avg_rating, review_count = _event_rating_stats(db, [event.id]).get(event.id, (None, 0))
    return serialize_event(
        event,
        counts.get(event.id, 0),
        average_rating=avg_rating,
        review_count=review_count,
    )


def create_event(db: Session, organizer: User, payload: EventCreate) -> EventResponse:
    event = Event(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        location=payload.location,
        date=payload.date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        capacity=payload.capacity,
        price=payload.price,
        image_url=payload.image_url,
        status=payload.status,
        organizer_id=organizer.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    event.organizer = organizer
    return serialize_event(event, booked_count=0)


def update_event(
    db: Session, event_id: int, organizer: User, payload: EventUpdate
) -> EventResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to modify this event.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    new_start = update_data.get("start_time", event.start_time)
    new_end = update_data.get("end_time", event.end_time)
    if new_end <= new_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be after start time.",
        )

    booked_count = _confirmed_booking_counts(db, [event.id]).get(event.id, 0)
    if "capacity" in update_data and update_data["capacity"] < booked_count:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Capacity cannot be lower than the current confirmed bookings ({booked_count}).",
        )

    for field, value in update_data.items():
        setattr(event, field, value)

    db.add(event)
    db.commit()
    db.refresh(event)
    return serialize_event(event, booked_count=booked_count)


def delete_event(db: Session, event_id: int, organizer: User) -> None:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this event.",
        )
    db.delete(event)
    db.commit()


def duplicate_event(db: Session, event_id: int, organizer: User) -> EventResponse:
    source = get_event_or_404(db, event_id)
    if source.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to duplicate this event.",
        )

    suffix = " (Copy)"
    base_title = source.title[: 200 - len(suffix)]
    next_date = source.date if source.date >= date.today() else date.today() + timedelta(days=7)

    clone = Event(
        title=f"{base_title}{suffix}",
        description=source.description,
        category=source.category,
        location=source.location,
        date=next_date,
        start_time=source.start_time,
        end_time=source.end_time,
        capacity=source.capacity,
        price=source.price,
        image_url=source.image_url,
        status=EventStatus.DRAFT,
        organizer_id=organizer.id,
    )
    db.add(clone)
    db.commit()
    db.refresh(clone)
    clone.organizer = organizer
    return serialize_event(clone, booked_count=0)
