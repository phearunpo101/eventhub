from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.session_item import EventSession
from app.models.user import User
from app.schemas.agenda import SessionCreate, SessionResponse
from app.services.event_service import get_event_or_404


def list_sessions(db: Session, event_id: int) -> list[SessionResponse]:
    get_event_or_404(db, event_id)
    items = db.scalars(
        select(EventSession)
        .where(EventSession.event_id == event_id)
        .order_by(EventSession.start_time.asc(), EventSession.sort_order.asc(), EventSession.id.asc())
    ).all()
    return [SessionResponse.model_validate(item) for item in items]


def create_session(
    db: Session,
    event_id: int,
    organizer: User,
    payload: SessionCreate,
) -> SessionResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event organizer can manage agenda sessions.",
        )

    item = EventSession(
        event_id=event.id,
        title=payload.title,
        speaker=payload.speaker,
        description=payload.description,
        start_time=payload.start_time,
        end_time=payload.end_time,
        sort_order=payload.sort_order,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return SessionResponse.model_validate(item)


def delete_session(
    db: Session,
    event_id: int,
    session_id: int,
    organizer: User,
) -> None:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event organizer can delete agenda sessions.",
        )

    item = db.scalar(
        select(EventSession).where(
            EventSession.id == session_id,
            EventSession.event_id == event.id,
        )
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agenda session not found.",
        )

    db.delete(item)
    db.commit()
