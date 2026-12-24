from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.promo_code import PromoCode
from app.models.user import User
from app.schemas.promo_code import PromoCodeCreate, PromoCodeResponse, PromoValidationResponse
from app.services.event_service import get_event_or_404


def create_promo_code(
    db: Session,
    event_id: int,
    organizer: User,
    payload: PromoCodeCreate,
) -> PromoCodeResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to manage promo codes for this event.",
        )

    existing = db.scalar(
        select(PromoCode).where(
            PromoCode.event_id == event.id,
            PromoCode.code == payload.code,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Promo code '{payload.code}' already exists for this event.",
        )

    promo = PromoCode(
        event_id=event.id,
        code=payload.code,
        discount_percent=payload.discount_percent,
        max_uses=payload.max_uses,
    )
    db.add(promo)
    db.commit()
    db.refresh(promo)
    return PromoCodeResponse.model_validate(promo)


def list_promo_codes(
    db: Session,
    event_id: int,
    organizer: User,
) -> list[PromoCodeResponse]:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view promo codes for this event.",
        )

    promos = db.scalars(
        select(PromoCode)
        .where(PromoCode.event_id == event.id)
        .order_by(PromoCode.created_at.desc(), PromoCode.id.desc())
    ).all()
    return [PromoCodeResponse.model_validate(p) for p in promos]


def deactivate_promo_code(
    db: Session,
    event_id: int,
    promo_id: int,
    organizer: User,
) -> PromoCodeResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to manage promo codes for this event.",
        )

    promo = db.scalar(
        select(PromoCode).where(PromoCode.id == promo_id, PromoCode.event_id == event.id)
    )
    if not promo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promo code not found.",
        )

    promo.is_active = False
    db.add(promo)
    db.commit()
    db.refresh(promo)
    return PromoCodeResponse.model_validate(promo)


def resolve_usable_promo(db: Session, event_id: int, raw_code: str) -> PromoCode | None:
    cleaned = raw_code.strip().upper().replace(" ", "")
    if not cleaned:
        return None
    promo = db.scalar(
        select(PromoCode).where(
            PromoCode.event_id == event_id,
            PromoCode.code == cleaned,
        )
    )
    if not promo or not promo.is_active:
        return None
    if promo.max_uses is not None and promo.used_count >= promo.max_uses:
        return None
    return promo


def validate_promo_code(db: Session, event_id: int, code: str) -> PromoValidationResponse:
    get_event_or_404(db, event_id)
    cleaned = code.strip().upper().replace(" ", "")
    promo = resolve_usable_promo(db, event_id, cleaned)
    if not promo:
        return PromoValidationResponse(
            valid=False,
            code=cleaned,
            discount_percent=0,
            message="Invalid, inactive, or fully redeemed promo code.",
        )
    return PromoValidationResponse(
        valid=True,
        code=promo.code,
        discount_percent=promo.discount_percent,
        message=f"{promo.discount_percent}% discount applied.",
    )
