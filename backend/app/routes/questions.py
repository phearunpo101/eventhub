from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user, require_organizer
from app.database.session import get_db
from app.models.user import User
from app.schemas.question import QuestionAnswer, QuestionCreate, QuestionResponse
from app.services import question_service

router = APIRouter(prefix="/events/{event_id}/questions", tags=["Q&A"])


@router.get("", response_model=list[QuestionResponse])
def list_event_questions(
    event_id: int,
    db: Session = Depends(get_db),
) -> list[QuestionResponse]:
    return question_service.list_questions(db, event_id)


@router.post("", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED)
def ask_event_question(
    event_id: int,
    payload: QuestionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuestionResponse:
    return question_service.ask_question(db, event_id, current_user, payload)


@router.put("/{question_id}/answer", response_model=QuestionResponse)
def answer_event_question(
    event_id: int,
    question_id: int,
    payload: QuestionAnswer,
    organizer: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> QuestionResponse:
    return question_service.answer_question(db, event_id, question_id, organizer, payload)


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event_question(
    event_id: int,
    question_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    question_service.delete_question(db, event_id, question_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
