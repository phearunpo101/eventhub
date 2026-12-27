from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.user import User
from app.schemas.announcement import AnnouncementCreate, AnnouncementResponse
from app.services import announcement_service

router = APIRouter(prefix="/events/{event_id}/announcements", tags=["Announcements"])


@router.get("", response_model=list[AnnouncementResponse])
def list_event_announcements(
    event_id: int,
    db: Session = Depends(get_db),
) -> list[AnnouncementResponse]:
    return announcement_service.list_announcements(db, event_id)


@router.post("", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
def post_event_announcement(
    event_id: int,
    payload: AnnouncementCreate,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> AnnouncementResponse:
    return announcement_service.create_announcement(db, event_id, organizer, payload)


@router.delete("/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event_announcement(
    event_id: int,
    announcement_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> Response:
    announcement_service.delete_announcement(db, event_id, announcement_id, organizer)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
