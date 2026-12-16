from datetime import datetime
from pydantic import BaseModel, ConfigDict


class WaitlistStatusResponse(BaseModel):
    event_id: int
    on_waitlist: bool
    position: int | None = None
    total_waitlisted: int = 0


class WaitlistEntryResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    created_at: datetime
    position: int

    model_config = ConfigDict(from_attributes=True)
