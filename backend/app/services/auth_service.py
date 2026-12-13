from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.user import (
    AuthResponse,
    PasswordChangeRequest,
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

