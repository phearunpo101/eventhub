from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.event import Event
from app.models.favorite import FavoriteEvent
from app.models.user import User
from app.schemas.event import EventResponse
from app.schemas.favorite import FavoriteToggleResponse
from app.services.event_service import (
    _confirmed_booking_counts,
    get_event_or_404,
    serialize_event,
)


def toggle_favorite(db: Session, user: User, event_id: int) -> FavoriteToggleResponse:
    get_event_or_404(db, event_id)
    existing = db.scalar(
        select(FavoriteEvent).where(
            FavoriteEvent.user_id == user.id,
            FavoriteEvent.event_id == event_id,
        )
    )
    if existing:
        db.delete(existing)
        db.commit()
        return FavoriteToggleResponse(event_id=event_id, is_favorited=False)

    fav = FavoriteEvent(user_id=user.id, event_id=event_id)
    db.add(fav)
    db.commit()
    return FavoriteToggleResponse(event_id=event_id, is_favorited=True)


def list_favorite_ids(db: Session, user: User) -> list[int]:
    return list(
        db.scalars(
            select(FavoriteEvent.event_id)
            .where(FavoriteEvent.user_id == user.id)
            .order_by(FavoriteEvent.created_at.desc())
        ).all()
    )


def list_favorite_events(db: Session, user: User) -> list[EventResponse]:
    favs = db.scalars(
        select(FavoriteEvent)
        .options(joinedload(FavoriteEvent.event).joinedload(Event.organizer))
        .where(FavoriteEvent.user_id == user.id)
        .order_by(FavoriteEvent.created_at.desc())
    ).all()

    events = [fav.event for fav in favs if fav.event is not None]
    counts = _confirmed_booking_counts(db, [event.id for event in events])
    return [serialize_event(event, counts.get(event.id, 0)) for event in events]
