from datetime import date as DateType, datetime, time
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.event import EventStatus
from app.utilities.constants import EVENT_CATEGORIES

_CANONICAL_CATEGORIES = {cat.lower(): cat for cat in EVENT_CATEGORIES}


def _validate_category_value(value: str) -> str:
    cleaned = value.strip()
    canonical = _CANONICAL_CATEGORIES.get(cleaned.lower())
    if canonical is None:
        allowed = ", ".join(EVENT_CATEGORIES)
        raise ValueError(f"Category must be one of: {allowed}.")
    return canonical


class OrganizerSummary(BaseModel):
    id: int
    name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class EventBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    category: str = Field(..., min_length=2, max_length=80)
    location: str = Field(..., min_length=2, max_length=255)
    date: DateType
    start_time: time
    end_time: time
    capacity: int = Field(..., gt=0, le=100000)
    price: Decimal = Field(..., ge=Decimal("0.00"), le=Decimal("999999.99"))
    image_url: str | None = Field(default=None, max_length=500)
    status: EventStatus = EventStatus.PUBLISHED

    @field_validator("title", "description", "location")
    @classmethod
    def strip_required_strings(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _validate_category_value(value)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
            raise ValueError("Banner image URL must start with http:// or https://.")
        return cleaned

    @model_validator(mode="after")
    def validate_times(self) -> "EventBase":
        if self.end_time <= self.start_time:
            raise ValueError("End time must be after start time.")
        return self


class EventCreate(EventBase):
    @field_validator("date")
    @classmethod
    def date_cannot_be_in_past(cls, value: DateType) -> DateType:
        if value < DateType.today():
            raise ValueError("Event date cannot be in the past.")
        return value


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, min_length=10, max_length=5000)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    location: str | None = Field(default=None, min_length=2, max_length=255)
    date: DateType | None = None
    start_time: time | None = None
    end_time: time | None = None
    capacity: int | None = Field(default=None, gt=0, le=100000)
    price: Decimal | None = Field(default=None, ge=Decimal("0.00"), le=Decimal("999999.99"))
    image_url: str | None = Field(default=None, max_length=500)
    status: EventStatus | None = None

    @field_validator("title", "description", "location")
    @classmethod
    def strip_optional_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_optional_category(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_category_value(value)

    @field_validator("date")
    @classmethod
    def date_cannot_be_in_past(cls, value: DateType | None) -> DateType | None:
        if value is not None and value < DateType.today():
            raise ValueError("Event date cannot be in the past.")
        return value

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
            raise ValueError("Banner image URL must start with http:// or https://.")
        return cleaned


class EventResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    location: str
    date: DateType
    start_time: time
    end_time: time
    capacity: int
    price: Decimal
    image_url: str | None
    status: EventStatus = EventStatus.PUBLISHED
    organizer_id: int
    organizer: OrganizerSummary | None = None
    booked_count: int = 0
    available_seats: int = 0
    average_rating: float | None = None
    review_count: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedEventsResponse(BaseModel):
    items: list[EventResponse]
    total: int
    page: int
    limit: int
    pages: int
