from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.user import User
from app.schemas.agenda import SessionCreate, SessionResponse
from app.services import agenda_service

router = APIRouter(prefix="/events/{event_id}/agenda", tags=["Agenda"])


@router.get("", response_model=list[SessionResponse])
def list_event_agenda(
    event_id: int,
    db: Session = Depends(get_db),
) -> list[SessionResponse]:
    return agenda_service.list_sessions(db, event_id)


@router.post("", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
def add_event_session(
    event_id: int,
    payload: SessionCreate,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> SessionResponse:
    return agenda_service.create_session(db, event_id, organizer, payload)


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_event_session(
    event_id: int,
    session_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> Response:
    agenda_service.delete_session(db, event_id, session_id, organizer)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
