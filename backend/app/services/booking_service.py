from datetime import date
from decimal import Decimal
import secrets

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event, EventStatus
from app.models.user import User
from app.schemas.booking import AttendeeDashboardStats, BookingResponse
from app.services import notification_service, promo_service
from app.services.event_service import get_event_or_404


def _serialize_booking(booking: Booking) -> BookingResponse:
    return BookingResponse.model_validate(booking)


def _generate_ticket_code(event_id: int) -> str:
    return f"EH-{event_id:04d}-{secrets.token_hex(3).upper()}"


def _confirmed_count_for_event(db: Session, event_id: int) -> int:
    return int(
        db.scalar(
            select(func.coalesce(func.sum(Booking.quantity), 0)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
        or 0
    )


def create_booking(
    db: Session,
    user: User,
    event_id: int,
    quantity: int = 1,
    promo_code: str | None = None,
) -> BookingResponse:
    event: Event = get_event_or_404(db, event_id)

    if event.organizer_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organizers cannot book their own events.",
        )

    if event.status != EventStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot book an event with status '{event.status.value}'.",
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
    remaining = max(event.capacity - booked_count, 0)
    if remaining <= 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This event is sold out.",
        )
    if quantity > remaining:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Only {remaining} seat(s) remaining for this event.",
        )

    base_total = (event.price * quantity).quantize(Decimal("0.01"))
    applied_promo_code: str | None = None
    total_paid = base_total

    if promo_code and promo_code.strip():
        promo = promo_service.resolve_usable_promo(db, event.id, promo_code)
        if not promo:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid, inactive, or fully redeemed promo code.",
            )
        discount_factor = Decimal(100 - promo.discount_percent) / Decimal(100)
        total_paid = (base_total * discount_factor).quantize(Decimal("0.01"))
        applied_promo_code = promo.code
        promo.used_count += 1
        db.add(promo)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        quantity=quantity,
        ticket_code=_generate_ticket_code(event.id),
        promo_code_used=applied_promo_code,
        total_paid=total_paid,
        status=BookingStatus.CONFIRMED,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    notification_service.create_notification(
        db=db,
        user_id=user.id,
        title="Booking Confirmed",
        message=f"You reserved {quantity} seat(s) for \"{event.title}\" (Ticket {booking.ticket_code}).",
        link=f"/events/{event.id}",
    )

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

    event_title = booking.event.title if booking.event else f"Event #{booking.event_id}"
    notification_service.create_notification(
        db=db,
        user_id=user.id,
        title="Booking Cancelled",
        message=f"Your booking for \"{event_title}\" has been cancelled and your seat(s) released.",
        link="/bookings",
    )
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
