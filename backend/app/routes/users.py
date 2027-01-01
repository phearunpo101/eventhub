from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.user import PasswordChangeRequest, UserResponse, UserUpdate
from app.services import auth_service

router = APIRouter(tags=["Users"])


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.put("/me", response_model=UserResponse)
def update_current_user(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    updated = auth_service.update_user_profile(db, current_user, payload)
    return UserResponse.model_validate(updated)


@router.put("/me/password")
def change_current_user_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    auth_service.change_password(db, current_user, payload)
    return {"message": "Password updated successfully."}


@router.get("/me/export")
def export_current_user_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return auth_service.export_user_data(db, current_user)

