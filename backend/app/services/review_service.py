from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.review import Review
from app.models.user import User
from app.schemas.review import EventReviewsSummary, ReviewCreate, ReviewResponse
from app.services.event_service import get_event_or_404


def _serialize_review(review: Review) -> ReviewResponse:
    return ReviewResponse(
        id=review.id,
        event_id=review.event_id,
        user_id=review.user_id,
        author_name=review.user.name if review.user else "Attendee",
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


def list_event_reviews(db: Session, event_id: int) -> EventReviewsSummary:
    get_event_or_404(db, event_id)
    reviews = db.scalars(
        select(Review)
        .options(joinedload(Review.user))
        .where(Review.event_id == event_id)
        .order_by(Review.created_at.desc(), Review.id.desc())
    ).all()

    count = len(reviews)
    avg = round(sum(r.rating for r in reviews) / count, 1) if count > 0 else None
    return EventReviewsSummary(
        event_id=event_id,
        average_rating=avg,
        review_count=count,
        reviews=[_serialize_review(r) for r in reviews],
    )


def upsert_review(
    db: Session,
    user: User,
    event_id: int,
    payload: ReviewCreate,
) -> ReviewResponse:
    event = get_event_or_404(db, event_id)

    if event.organizer_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organizers cannot review their own events.",
        )

    confirmed_booking = db.scalar(
        select(Booking).where(
            Booking.user_id == user.id,
            Booking.event_id == event.id,
            Booking.status == BookingStatus.CONFIRMED,
        )
    )
    if not confirmed_booking:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only attendees with a confirmed booking can review this event.",
        )

    existing = db.scalar(
        select(Review)
        .options(joinedload(Review.user))
        .where(Review.user_id == user.id, Review.event_id == event.id)
    )
    if existing:
        existing.rating = payload.rating
        existing.comment = payload.comment
        db.add(existing)
        db.commit()
        db.refresh(existing)
        existing.user = user
        return _serialize_review(existing)

    review = Review(
        user_id=user.id,
        event_id=event.id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    review.user = user
    return _serialize_review(review)


def delete_review(db: Session, review_id: int, user: User) -> None:
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found.",
        )
    if review.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this review.",
        )
    db.delete(review)
    db.commit()
