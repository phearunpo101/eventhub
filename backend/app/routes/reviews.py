from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.review import EventReviewsSummary, ReviewCreate, ReviewResponse
from app.services import review_service

router = APIRouter(tags=["Reviews"])


@router.get("/events/{event_id}/reviews", response_model=EventReviewsSummary)
def list_event_reviews(event_id: int, db: Session = Depends(get_db)) -> EventReviewsSummary:
    return review_service.list_event_reviews(db, event_id)


@router.post(
    "/events/{event_id}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_event_review(
    event_id: int,
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewResponse:
    return review_service.upsert_review(db, current_user, event_id, payload)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    review_service.delete_review(db, review_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
