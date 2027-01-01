from datetime import time
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class SessionCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    speaker: str | None = Field(default=None, max_length=120)
    description: str | None = Field(default=None, max_length=1500)
    start_time: time
    end_time: time
    sort_order: int = Field(default=0, ge=0, le=1000)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Session title must be at least 3 characters.")
        return cleaned

    @field_validator("speaker", "description")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @model_validator(mode="after")
    def validate_times(self) -> "SessionCreate":
        if self.end_time <= self.start_time:
            raise ValueError("Session end time must be after start time.")
        return self


class SessionResponse(BaseModel):
    id: int
    event_id: int
    title: str
    speaker: str | None = None
    description: str | None = None
    start_time: time
    end_time: time
    sort_order: int = 0

    model_config = ConfigDict(from_attributes=True)
