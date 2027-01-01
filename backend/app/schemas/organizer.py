from datetime import date as DateType, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field

from app.models.booking import BookingStatus
from app.models.event import EventStatus
from app.schemas.event import EventResponse


class CategoryBreakdownItem(BaseModel):
    category: str
    event_count: int
    confirmed_bookings: int
    revenue: Decimal


class OrganizerEventMetrics(BaseModel):
    id: int
    title: str
    category: str
    location: str
    date: DateType
    status: EventStatus = EventStatus.PUBLISHED
    capacity: int
    price: Decimal
    booked_count: int
    checked_in_count: int = 0
    waitlist_count: int = 0
    available_seats: int
    revenue: Decimal
    occupancy_rate: float
    average_rating: float | None = None


class OrganizerDashboardResponse(BaseModel):
    total_events: int
    upcoming_events: int
    total_confirmed_bookings: int
    total_checked_in: int = 0
    check_in_rate: float = 0.0
    total_waitlisted: int = 0
    total_revenue: Decimal
    average_occupancy_rate: float
    average_rating: float | None = None
    category_breakdown: list[CategoryBreakdownItem] = []
    events: list[OrganizerEventMetrics]


class EventAttendeeEntry(BaseModel):
    booking_id: int
    attendee_id: int
    attendee_name: str
    attendee_email: str
    quantity: int = 1
    ticket_code: str | None = None
    status: BookingStatus
    booking_date: datetime
    checked_in_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class PublicOrganizerProfile(BaseModel):
    id: int
    name: str
    joined_at: datetime
    published_events_count: int = 0
    total_reviews: int = 0
    average_rating: float | None = None
    events: list[EventResponse] = []


class CheckInByCodeRequest(BaseModel):
    ticket_code: str = Field(..., min_length=4, max_length=32)


class WaitlistAttendeeEntry(BaseModel):
    id: int
    position: int
    user_id: int
    attendee_name: str
    attendee_email: str
    joined_at: datetime
