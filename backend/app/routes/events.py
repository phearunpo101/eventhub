from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.event import EventStatus
from app.models.user import User
from app.schemas.event import EventCreate, EventResponse, EventUpdate, PaginatedEventsResponse
from app.services import event_service
from app.utilities.constants import EVENT_CATEGORIES

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("/categories", response_model=list[str])
def get_categories() -> list[str]:
    return EVENT_CATEGORIES


@router.get("", response_model=PaginatedEventsResponse)
def list_events(
    search: str | None = Query(default=None, description="Search by title, category, or location"),
    category: str | None = Query(default=None, description="Filter by category"),
    location: str | None = Query(default=None, description="Filter by location"),
    organizer_id: int | None = Query(default=None, description="Filter by organizer ID"),
    upcoming_only: bool = Query(default=False, description="Only return upcoming events"),
    free_only: bool = Query(default=False, description="Only return free events"),
    date_from: date | None = Query(default=None, description="Filter events on or after this date"),
    date_to: date | None = Query(default=None, description="Filter events on or before this date"),
    event_status: EventStatus | None = Query(default=None, alias="status", description="Filter by event status"),
    sort_by: Literal["date_asc", "date_desc", "price_asc", "price_desc", "newest"] = Query(
        default="date_asc", description="Sort order for events"
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=9, ge=1, le=50),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    return event_service.list_events(
        db=db,
        search=search,
        category=category,
        location=location,
        organizer_id=organizer_id,
        upcoming_only=upcoming_only,
        free_only=free_only,
        date_from=date_from,
        date_to=date_to,
        event_status=event_status,
        sort_by=sort_by,
        page=page,
        limit=limit,
    )


@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)) -> EventResponse:
    return event_service.get_event_detail(db, event_id)


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventResponse:
    return event_service.create_event(db, organizer, payload)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdate,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventResponse:
    return event_service.update_event(db, event_id, organizer, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> Response:
    event_service.delete_event(db, event_id, organizer)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/duplicate", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def duplicate_event(
    event_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventResponse:
    return event_service.duplicate_event(db, event_id, organizer)
