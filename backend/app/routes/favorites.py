from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.event import EventResponse
from app.schemas.favorite import FavoriteToggleResponse
from app.services import favorite_service

router = APIRouter(prefix="/favorites", tags=["Favorites"])


@router.get("", response_model=list[EventResponse])
def list_my_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    return favorite_service.list_favorite_events(db, current_user)


@router.get("/ids", response_model=list[int])
def list_my_favorite_ids(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[int]:
    return favorite_service.list_favorite_ids(db, current_user)


@router.post("/{event_id}", response_model=FavoriteToggleResponse)
def toggle_favorite(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FavoriteToggleResponse:
    return favorite_service.toggle_favorite(db, current_user, event_id)
