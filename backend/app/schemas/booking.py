from datetime import date as DateType, datetime, time
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field

from app.models.booking import BookingStatus


class BookingCreate(BaseModel):
    event_id: int = Field(..., gt=0)
    quantity: int = Field(default=1, ge=1, le=10)
    promo_code: str | None = Field(default=None, max_length=40)


class BookingEventSummary(BaseModel):
    id: int
    title: str
    category: str
    location: str
    date: DateType
    start_time: time
    end_time: time
    price: Decimal
    image_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


class BookingAttendeeSummary(BaseModel):
    id: int
    name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class BookingResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    quantity: int = 1
    ticket_code: str | None = None
    promo_code_used: str | None = None
    total_paid: Decimal = Decimal("0.00")
    booking_date: datetime
    checked_in_at: datetime | None = None
    status: BookingStatus
    event: BookingEventSummary | None = None
    user: BookingAttendeeSummary | None = None

    model_config = ConfigDict(from_attributes=True)


class AttendeeDashboardStats(BaseModel):
    total_bookings: int
    upcoming_confirmed: int
    past_attended: int
    cancelled_bookings: int
