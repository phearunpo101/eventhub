from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.security import (
    create_access_token,
    create_password_reset_token,
    decode_password_reset_token,
    hash_password,
    verify_password,
)
from app.config import get_settings
from app.models.booking import Booking
from app.models.favorite import FavoriteEvent
from app.models.notification import Notification
from app.models.review import Review
from app.models.user import User
from app.schemas.user import (
    AuthResponse,
    PasswordChangeRequest,
    PasswordResetConfirm,
    PasswordResetRequest,
    PasswordResetResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserUpdate,
)


def register_user(db: Session, payload: UserRegister) -> AuthResponse:
    normalized_email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role.value)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


def login_user(db: Session, payload: UserLogin) -> AuthResponse:
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(subject=user.id, role=user.role.value)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


def update_user_profile(db: Session, current_user: User, payload: UserUpdate) -> User:
    if payload.email is not None:
        normalized_email = payload.email.strip().lower()
        if normalized_email != current_user.email:
            existing = db.scalar(select(User).where(User.email == normalized_email))
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="This email is already in use by another account.",
                )
            current_user.email = normalized_email

    if payload.name is not None:
        cleaned_name = payload.name.strip()
        if len(cleaned_name) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Name must be at least 2 characters long.",
            )
        current_user.name = cleaned_name

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


def change_password(db: Session, current_user: User, payload: PasswordChangeRequest) -> None:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.add(current_user)
    db.commit()


def request_password_reset(db: Session, payload: PasswordResetRequest) -> PasswordResetResponse:
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    token: str | None = None
    if user:
        token = create_password_reset_token(user.id)

    settings = get_settings()
    return PasswordResetResponse(
        message="If an account exists for that email, a password reset token has been issued.",
        reset_token=token if not settings.is_production else None,
    )


def confirm_password_reset(db: Session, payload: PasswordResetConfirm) -> dict[str, str]:
    user_id = decode_password_reset_token(payload.token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    user.password_hash = hash_password(payload.new_password)
    db.add(user)
    db.commit()
    return {"message": "Password has been reset successfully. You may now log in."}


def export_user_data(db: Session, current_user: User) -> dict[str, Any]:
    bookings = db.scalars(
        select(Booking)
        .where(Booking.user_id == current_user.id)
        .order_by(Booking.booking_date.desc())
    ).all()
    reviews = db.scalars(
        select(Review)
        .where(Review.user_id == current_user.id)
        .order_by(Review.created_at.desc())
    ).all()
    favorite_ids = list(
        db.scalars(
            select(FavoriteEvent.event_id).where(FavoriteEvent.user_id == current_user.id)
        ).all()
    )
    notifications = db.scalars(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
    ).all()

    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "profile": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "role": current_user.role.value,
            "created_at": current_user.created_at.isoformat(),
        },
        "bookings": [
            {
                "id": b.id,
                "event_id": b.event_id,
                "quantity": b.quantity,
                "ticket_code": b.ticket_code,
                "promo_code_used": b.promo_code_used,
                "total_paid": str(b.total_paid),
                "status": b.status.value,
                "booking_date": b.booking_date.isoformat(),
                "checked_in_at": b.checked_in_at.isoformat() if b.checked_in_at else None,
            }
            for b in bookings
        ],
        "reviews": [
            {
                "id": r.id,
                "event_id": r.event_id,
                "rating": r.rating,
                "comment": r.comment,
                "created_at": r.created_at.isoformat(),
            }
            for r in reviews
        ],
        "favorite_event_ids": favorite_ids,
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notifications
        ],
    }

