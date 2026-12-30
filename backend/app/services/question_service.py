from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.question import EventQuestion
from app.models.user import User
from app.schemas.question import QuestionAnswer, QuestionCreate, QuestionResponse
from app.services import notification_service
from app.services.event_service import get_event_or_404


def _serialize(item: EventQuestion) -> QuestionResponse:
    return QuestionResponse(
        id=item.id,
        event_id=item.event_id,
        user_id=item.user_id,
        author_name=item.user.name if item.user else "Guest",
        question=item.question,
        answer=item.answer,
        answered_at=item.answered_at,
        created_at=item.created_at,
    )


def list_questions(db: Session, event_id: int) -> list[QuestionResponse]:
    get_event_or_404(db, event_id)
    items = db.scalars(
        select(EventQuestion)
        .options(joinedload(EventQuestion.user))
        .where(EventQuestion.event_id == event_id)
        .order_by(EventQuestion.created_at.desc(), EventQuestion.id.desc())
    ).all()
    return [_serialize(item) for item in items]


def ask_question(
    db: Session,
    event_id: int,
    user: User,
    payload: QuestionCreate,
) -> QuestionResponse:
    event = get_event_or_404(db, event_id)

    item = EventQuestion(
        event_id=event.id,
        user_id=user.id,
        question=payload.question,
    )
    db.add(item)
    db.flush()

    if event.organizer_id != user.id:
        notification_service.create_notification(
            db=db,
            user_id=event.organizer_id,
            title=f"New Question: {event.title}",
            message=f"{user.name} asked: \"{payload.question[:180]}\"",
            link=f"/events/{event.id}",
            commit=False,
        )

    db.commit()
    db.refresh(item)
    item.user = user
    return _serialize(item)


def answer_question(
    db: Session,
    event_id: int,
    question_id: int,
    organizer: User,
    payload: QuestionAnswer,
) -> QuestionResponse:
    event = get_event_or_404(db, event_id)
    if event.organizer_id != organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event organizer can answer questions.",
        )

    item = db.scalar(
        select(EventQuestion)
        .options(joinedload(EventQuestion.user))
        .where(EventQuestion.id == question_id, EventQuestion.event_id == event.id)
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found.",
        )

    item.answer = payload.answer
    item.answered_at = datetime.now(timezone.utc)
    db.add(item)

    if item.user_id != organizer.id:
        notification_service.create_notification(
            db=db,
            user_id=item.user_id,
            title=f"Question Answered: {event.title}",
            message=f"Organizer replied: \"{payload.answer[:180]}\"",
            link=f"/events/{event.id}",
            commit=False,
        )

    db.commit()
    db.refresh(item)
    return _serialize(item)


def delete_question(
    db: Session,
    event_id: int,
    question_id: int,
    user: User,
) -> None:
    event = get_event_or_404(db, event_id)
    item = db.scalar(
        select(EventQuestion).where(
            EventQuestion.id == question_id,
            EventQuestion.event_id == event.id,
        )
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found.",
        )
    if item.user_id != user.id and event.organizer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this question.",
        )
    db.delete(item)
    db.commit()
