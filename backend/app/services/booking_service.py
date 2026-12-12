from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User
from app.schemas.booking import AttendeeDashboardStats, BookingResponse
from app.services.event_service import get_event_or_404


def _serialize_booking(booking: Booking) -> BookingResponse:
    return BookingResponse.model_validate(booking)


def _confirmed_count_for_event(db: Session, event_id: int) -> int:
    return (
        db.scalar(
            select(func.count(Booking.id)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
        or 0
    )


def create_booking(db: Session, user: User, event_id: int) -> BookingResponse:
    event: Event = get_event_or_404(db, event_id)

    if event.organizer_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organizers cannot book their own events.",
        )

    if event.date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book a past event.",
        )

    existing_confirmed = db.scalar(
        select(Booking).where(
            Booking.user_id == user.id,
            Booking.event_id == event.id,
            Booking.status == BookingStatus.CONFIRMED,
        )
    )
    if existing_confirmed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a confirmed booking for this event.",
        )

    booked_count = _confirmed_count_for_event(db, event.id)
    if booked_count >= event.capacity:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This event is sold out.",
        )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        status=BookingStatus.CONFIRMED,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    loaded = db.scalar(
        select(Booking)
        .options(joinedload(Booking.event), joinedload(Booking.user))
        .where(Booking.id == booking.id)
    )
    return _serialize_booking(loaded or booking)


def list_user_bookings(
    db: Session,
    user: User,
    status_filter: BookingStatus | None = None,
) -> list[BookingResponse]:
    stmt = (
        select(Booking)
        .options(joinedload(Booking.event), joinedload(Booking.user))
        .where(Booking.user_id == user.id)
    )
    if status_filter is not None:
        stmt = stmt.where(Booking.status == status_filter)

    bookings = db.scalars(stmt.order_by(Booking.booking_date.desc(), Booking.id.desc())).all()
    return [_serialize_booking(item) for item in bookings]


def get_booking_detail(db: Session, booking_id: int, user: User) -> BookingResponse:
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.event), joinedload(Booking.user))
        .where(Booking.id == booking_id)
    )
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found.",
        )
    if booking.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this booking.",
        )
    return _serialize_booking(booking)


def cancel_booking(db: Session, booking_id: int, user: User) -> BookingResponse:
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.event), joinedload(Booking.user))
        .where(Booking.id == booking_id)
    )
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found.",
        )
    if booking.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to cancel this booking.",
        )
    if booking.status == BookingStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This booking is already cancelled.",
        )

    booking.status = BookingStatus.CANCELLED
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return _serialize_booking(booking)


def get_attendee_stats(db: Session, user: User) -> AttendeeDashboardStats:
    bookings = db.scalars(
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user.id)
    ).all()

    today = date.today()
    upcoming_confirmed = 0
    past_attended = 0
    cancelled_bookings = 0

    for item in bookings:
        if item.status == BookingStatus.CANCELLED:
            cancelled_bookings += 1
        elif item.event and item.event.date < today:
            past_attended += 1
        else:
            upcoming_confirmed += 1

    return AttendeeDashboardStats(
        total_bookings=len(bookings),
        upcoming_confirmed=upcoming_confirmed,
        past_attended=past_attended,
        cancelled_bookings=cancelled_bookings,
    )
