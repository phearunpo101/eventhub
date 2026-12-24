from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class PromoCodeCreate(BaseModel):
    code: str = Field(..., min_length=3, max_length=40)
    discount_percent: int = Field(..., ge=1, le=100)
    max_uses: int | None = Field(default=None, gt=0, le=100000)

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        cleaned = value.strip().upper().replace(" ", "")
        if len(cleaned) < 3:
            raise ValueError("Promo code must be at least 3 non-space characters.")
        return cleaned


class PromoCodeResponse(BaseModel):
    id: int
    event_id: int
    code: str
    discount_percent: int
    max_uses: int | None = None
    used_count: int = 0
    is_active: bool = True
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PromoValidationResponse(BaseModel):
    valid: bool
    code: str
    discount_percent: int = 0
    message: str
