from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import require_organizer
from app.database.session import get_db
from app.models.user import User
from app.schemas.promo_code import PromoCodeCreate, PromoCodeResponse, PromoValidationResponse
from app.services import promo_service

router = APIRouter(tags=["Promo Codes"])


@router.get("/events/{event_id}/promos/validate", response_model=PromoValidationResponse)
def validate_promo(
    event_id: int,
    code: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
) -> PromoValidationResponse:
    return promo_service.validate_promo_code(db, event_id, code)


@router.post(
    "/organizer/events/{event_id}/promos",
    response_model=PromoCodeResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_promo(
    event_id: int,
    payload: PromoCodeCreate,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> PromoCodeResponse:
    return promo_service.create_promo_code(db, event_id, organizer, payload)


@router.get("/organizer/events/{event_id}/promos", response_model=list[PromoCodeResponse])
def list_promos(
    event_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> list[PromoCodeResponse]:
    return promo_service.list_promo_codes(db, event_id, organizer)


@router.delete(
    "/organizer/events/{event_id}/promos/{promo_id}",
    response_model=PromoCodeResponse,
)
def deactivate_promo(
    event_id: int,
    promo_id: int,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> PromoCodeResponse:
    return promo_service.deactivate_promo_code(db, event_id, promo_id, organizer)
