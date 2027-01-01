from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.booking import BookingStatus
from app.models.user import User
from app.schemas.organizer import (
    CheckInByCodeRequest,
    EventAttendeeEntry,
    OrganizerDashboardResponse,
    PublicOrganizerProfile,
    WaitlistAttendeeEntry,
)
from app.services import organizer_service

router = APIRouter(prefix="/organizer", tags=["Organizer"])
public_router = APIRouter(prefix="/organizers", tags=["Organizer"])


@public_router.get("/{organizer_id}", response_model=PublicOrganizerProfile)
def get_public_organizer_profile(
    organizer_id: int,
    db: Session = Depends(get_db),
) -> PublicOrganizerProfile:
    return organizer_service.get_public_organizer_profile(db, organizer_id)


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


@router.post(
    "/events/{event_id}/attendees/{booking_id}/checkin",
    response_model=EventAttendeeEntry,
)
def toggle_attendee_checkin(
    event_id: int,
    booking_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventAttendeeEntry:
    return organizer_service.toggle_attendee_checkin(
        db=db,
        event_id=event_id,
        booking_id=booking_id,
        organizer=organizer,
    )


@router.post(
    "/events/{event_id}/checkin-by-code",
    response_model=EventAttendeeEntry,
)
def checkin_by_code(
    event_id: int,
    payload: CheckInByCodeRequest,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventAttendeeEntry:
    return organizer_service.checkin_by_ticket_code(
        db=db,
        event_id=event_id,
        ticket_code=payload.ticket_code,
        organizer=organizer,
    )


@router.get("/events/{event_id}/waitlist", response_model=list[WaitlistAttendeeEntry])
def get_event_waitlist(
    event_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> list[WaitlistAttendeeEntry]:
    return organizer_service.list_event_waitlist(db, event_id, organizer)
