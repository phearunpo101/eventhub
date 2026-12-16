from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.waitlist import WaitlistStatusResponse
from app.services import waitlist_service

router = APIRouter(prefix="/events/{event_id}/waitlist", tags=["Waitlist"])


@router.get("/status", response_model=WaitlistStatusResponse)
def get_waitlist_status(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaitlistStatusResponse:
    return waitlist_service.get_waitlist_status(db, current_user, event_id)


@router.post("", response_model=WaitlistStatusResponse, status_code=status.HTTP_201_CREATED)
def join_waitlist(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaitlistStatusResponse:
    return waitlist_service.join_waitlist(db, current_user, event_id)


@router.delete("", response_model=WaitlistStatusResponse)
def leave_waitlist(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaitlistStatusResponse:
    return waitlist_service.leave_waitlist(db, current_user, event_id)
