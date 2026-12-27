from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnnouncementCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    message: str = Field(..., min_length=5, max_length=3000)

    @field_validator("title", "message")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class AnnouncementResponse(BaseModel):
    id: int
    event_id: int
    author_id: int
    author_name: str
    title: str
    message: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
