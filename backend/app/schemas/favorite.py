from pydantic import BaseModel


class FavoriteToggleResponse(BaseModel):
    event_id: int
    is_favorited: bool
