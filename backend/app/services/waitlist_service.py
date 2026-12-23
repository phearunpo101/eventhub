from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus
from app.models.event import EventStatus
from app.models.user import User
from app.models.waitlist import WaitlistEntry
from app.schemas.waitlist import WaitlistStatusResponse
from app.services import notification_service
from app.services.booking_service import _confirmed_count_for_event
from app.services.event_service import get_event_or_404


def _compute_status(db: Session, user_id: int, event_id: int) -> WaitlistStatusResponse:
    ordered_user_ids = db.scalars(
        select(WaitlistEntry.user_id)
        .where(WaitlistEntry.event_id == event_id)
        .order_by(WaitlistEntry.created_at.asc(), WaitlistEntry.id.asc())
    ).all()

    total = len(ordered_user_ids)
    try:
        position = ordered_user_ids.index(user_id) + 1
        return WaitlistStatusResponse(
            event_id=event_id,
            on_waitlist=True,
            position=position,
            total_waitlisted=total,
        )
    except ValueError:
        return WaitlistStatusResponse(
            event_id=event_id,
            on_waitlist=False,
            position=None,
            total_waitlisted=total,
        )


def get_waitlist_status(db: Session, user: User, event_id: int) -> WaitlistStatusResponse:
    get_event_or_404(db, event_id)
    return _compute_status(db, user.id, event_id)


def join_waitlist(db: Session, user: User, event_id: int) -> WaitlistStatusResponse:
    event = get_event_or_404(db, event_id)

    if event.organizer_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organizers cannot join the waitlist for their own events.",
        )
    if event.status != EventStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Waitlist is only available for published events.",
        )
    if event.date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot join the waitlist for a past event.",
        )

    existing_booking = db.scalar(
        select(Booking).where(
            Booking.user_id == user.id,
            Booking.event_id == event.id,
            Booking.status == BookingStatus.CONFIRMED,
        )
    )
    if existing_booking:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a confirmed booking for this event.",
        )

    booked = _confirmed_count_for_event(db, event.id)
    if booked < event.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seats are still available — please book directly instead of joining the waitlist.",
        )

    existing_entry = db.scalar(
        select(WaitlistEntry).where(
            WaitlistEntry.user_id == user.id,
            WaitlistEntry.event_id == event.id,
        )
    )
    if existing_entry:
        return _compute_status(db, user.id, event.id)

    entry = WaitlistEntry(user_id=user.id, event_id=event.id)
    db.add(entry)
    db.commit()
    wl_status = _compute_status(db, user.id, event.id)
    notification_service.create_notification(
        db=db,
        user_id=user.id,
        title="Joined Waitlist",
        message=f"You are #{wl_status.position} on the waitlist for \"{event.title}\".",
        link=f"/events/{event.id}",
    )
    return wl_status


def leave_waitlist(db: Session, user: User, event_id: int) -> WaitlistStatusResponse:
    get_event_or_404(db, event_id)
    entry = db.scalar(
        select(WaitlistEntry).where(
            WaitlistEntry.user_id == user.id,
            WaitlistEntry.event_id == event_id,
        )
    )
    if entry:
        db.delete(entry)
        db.commit()
    return _compute_status(db, user.id, event_id)


def get_event_waitlist_count(db: Session, event_id: int) -> int:
    return int(
        db.scalar(select(func.count(WaitlistEntry.id)).where(WaitlistEntry.event_id == event_id))
        or 0
    )
