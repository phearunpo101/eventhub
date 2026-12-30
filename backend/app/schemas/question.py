from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class QuestionCreate(BaseModel):
    question: str = Field(..., min_length=5, max_length=1000)

    @field_validator("question")
    @classmethod
    def strip_question(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Question must be at least 5 characters.")
        return cleaned


class QuestionAnswer(BaseModel):
    answer: str = Field(..., min_length=2, max_length=2000)

    @field_validator("answer")
    @classmethod
    def strip_answer(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Answer must be at least 2 characters.")
        return cleaned


class QuestionResponse(BaseModel):
    id: int
    event_id: int
    user_id: int
    author_name: str
    question: str
    answer: str | None = None
    answered_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
