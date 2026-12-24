from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.booking import BookingStatus
from app.models.user import User
from app.schemas.booking import AttendeeDashboardStats, BookingCreate, BookingResponse
from app.services import booking_service

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    return booking_service.create_booking(
        db,
        current_user,
        payload.event_id,
        payload.quantity,
        payload.promo_code,
    )


@router.get("/me", response_model=list[BookingResponse])
def list_my_bookings(
    booking_status: BookingStatus | None = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingResponse]:
    return booking_service.list_user_bookings(db, current_user, status_filter=booking_status)


@router.get("/me/stats", response_model=AttendeeDashboardStats)
def get_my_booking_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AttendeeDashboardStats:
    return booking_service.get_attendee_stats(db, current_user)


@router.get("/{booking_id}", response_model=BookingResponse)
def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    return booking_service.get_booking_detail(db, booking_id, current_user)


@router.delete("/{booking_id}", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    return booking_service.cancel_booking(db, booking_id, current_user)
