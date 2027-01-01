from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import Base, engine, get_db
from app.models import (  # noqa: F401
    Booking,
    Event,
    EventAnnouncement,
    EventQuestion,
    EventSession,
    FavoriteEvent,
    Notification,
    PromoCode,
    Review,
    User,
    WaitlistEntry,
)
from app.routes import (
    agenda,
    announcements,
    auth,
    bookings,
    events,
    favorites,
    notifications,
    organizer,
    promos,
    questions,
    reviews,
    uploads,
    users,
    waitlist,
)
from app.utilities.exceptions import register_exception_handlers
from app.utilities.middleware import AuthRateLimitMiddleware, RequestTimingMiddleware

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    Base.metadata.create_all(bind=engine)
    yield


def create_app() -> FastAPI:
    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="EventHub REST API — Event Management Web Application.",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.add_middleware(
        AuthRateLimitMiddleware,
        max_requests=settings.auth_rate_limit_per_minute,
        window_seconds=60,
    )
    application.add_middleware(RequestTimingMiddleware)

    register_exception_handlers(application)

    application.include_router(auth.router)
    application.include_router(users.router)
    application.include_router(events.router)
    application.include_router(bookings.router)
    application.include_router(organizer.router)
    application.include_router(organizer.public_router)
    application.include_router(waitlist.router)
    application.include_router(favorites.router)
    application.include_router(reviews.router)
    application.include_router(promos.router)
    application.include_router(announcements.router)
    application.include_router(agenda.router)
    application.include_router(questions.router)
    application.include_router(notifications.router)
    application.include_router(uploads.router)

    uploads.BANNERS_DIR.mkdir(parents=True, exist_ok=True)
    application.mount("/uploads", StaticFiles(directory=str(uploads.UPLOAD_ROOT)), name="uploads")

    @application.get("/health", tags=["Health"])
    def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
        try:
            db.execute(text("SELECT 1"))
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database connection unavailable.",
            ) from exc
        return {
            "status": "ok",
            "service": settings.app_name,
            "version": settings.app_version,
            "database": "connected",
        }

    return application


app = create_app()
