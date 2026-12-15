from datetime import date as DateType, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict

from app.models.booking import BookingStatus
from app.models.event import EventStatus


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
    available_seats: int
    revenue: Decimal
    occupancy_rate: float


class OrganizerDashboardResponse(BaseModel):
    total_events: int
    upcoming_events: int
    total_confirmed_bookings: int
    total_revenue: Decimal
    average_occupancy_rate: float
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
