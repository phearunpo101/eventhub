from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.announcement import EventAnnouncement
from app.models.booking import Booking, BookingStatus
from app.models.user import User
from app.schemas.announcement import AnnouncementCreate, AnnouncementResponse
from app.services import notification_service
from app.services.event_service import get_event_or_404


def _serialize(item: EventAnnouncement) -> AnnouncementResponse:
    return AnnouncementResponse(
        id=item.id,
        event_id=item.event_id,
        author_id=item.author_id,
        author_name=item.author.name if item.author else "Organizer",
        title=item.title,
        message=item.message,
        created_at=item.created_at,
    )


def list_announcements(db: Session, event_id: int) -> list[AnnouncementResponse]:
    get_event_or_404(db, event_id)
    items = db.scalars(
        select(EventAnnouncement)
        .options(joinedload(EventAnnouncement.author))
        .where(EventAnnouncement.event_id == event_id)
        .order_by(EventAnnouncement.created_at.desc(), EventAnnouncement.id.desc())
    ).all()
    return [_serialize(item) for item in items]


def create_announcement(
    db: Session,
    event_id: int,
    organizer: User,
    payload: AnnouncementCreate,
) -> AnnouncementResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event organizer can post announcements.",
        )

    announcement = EventAnnouncement(
        event_id=event.id,
        author_id=organizer.id,
        title=payload.title,
        message=payload.message,
    )
    db.add(announcement)
    db.flush()

    attendee_ids = set(
        db.scalars(
            select(Booking.user_id).where(
                Booking.event_id == event.id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        ).all()
    )
    for user_id in attendee_ids:
        notification_service.create_notification(
            db=db,
            user_id=user_id,
            title=f"Update: {event.title}",
            message=f"{payload.title} — {payload.message[:200]}",
            link=f"/events/{event.id}",
            commit=False,
        )

    db.commit()
    db.refresh(announcement)
    announcement.author = organizer
    return _serialize(announcement)


def delete_announcement(
    db: Session,
    event_id: int,
    announcement_id: int,
    organizer: User,
) -> None:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event organizer can delete announcements.",
        )

    item = db.scalar(
        select(EventAnnouncement).where(
            EventAnnouncement.id == announcement_id,
            EventAnnouncement.event_id == event.id,
        )
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Announcement not found.",
        )

    db.delete(item)
    db.commit()
