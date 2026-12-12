from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.booking import BookingStatus
from app.models.user import User
from app.schemas.organizer import EventAttendeeEntry, OrganizerDashboardResponse
from app.services import organizer_service

router = APIRouter(prefix="/organizer", tags=["Organizer"])


@router.get("/dashboard", response_model=OrganizerDashboardResponse)
def get_dashboard(
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> OrganizerDashboardResponse:
    return organizer_service.get_organizer_dashboard(db, organizer)


@router.get("/events/{event_id}/attendees", response_model=list[EventAttendeeEntry])
def get_event_attendees(
    event_id: int,
    booking_status: BookingStatus | None = Query(default=None, alias="status"),
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> list[EventAttendeeEntry]:
    return organizer_service.list_event_attendees(
        db=db,
        event_id=event_id,
        organizer=organizer,
        status_filter=booking_status,
    )
