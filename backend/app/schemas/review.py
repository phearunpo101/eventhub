from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1500)

    @field_validator("comment")
    @classmethod
    def clean_comment(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ReviewResponse(BaseModel):
    id: int
    event_id: int
    user_id: int
    author_name: str
    rating: int
    comment: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EventReviewsSummary(BaseModel):
    event_id: int
    average_rating: float | None = None
    review_count: int = 0
    reviews: list[ReviewResponse] = []
