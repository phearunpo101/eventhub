from datetime import date, time, timedelta
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.security import hash_password
from app.database.session import Base, SessionLocal, engine
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


DEMO_ORGANIZER_EMAIL = "organizer@eventhub.dev"
DEMO_ATTENDEE_EMAIL = "attendee@eventhub.dev"


def _get_or_create_user(
    db: Session,
    name: str,
    email: str,
    password: str,
    role: UserRole,
) -> User:
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        return existing
    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=role,
    )
    db.add(user)
    db.flush()
    return user


def seed_database(db: Session) -> dict[str, int]:
    organizer = _get_or_create_user(
        db,
        name="Alex Morgan",
        email=DEMO_ORGANIZER_EMAIL,
        password="Organizer123!",
        role=UserRole.ORGANIZER,
    )
    attendee = _get_or_create_user(
        db,
        name="Jamie Chen",
        email=DEMO_ATTENDEE_EMAIL,
        password="Attendee123!",
        role=UserRole.ATTENDEE,
    )

    today = date.today()
    sample_events = [
        {
            "title": "Modern Full-Stack Engineering Summit",
            "description": "A full-day conference covering React, TypeScript, FastAPI, PostgreSQL performance tuning, and cloud-native deployments.",
            "category": "Conference",
            "location": "San Francisco, CA",
            "date": today + timedelta(days=7),
            "start_time": time(9, 0),
            "end_time": time(17, 0),
            "capacity": 120,
            "price": Decimal("79.00"),
            "image_url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
        },
        {
            "title": "Hands-On FastAPI & SQLAlchemy Workshop",
            "description": "Build production-grade REST APIs with Pydantic v2, async patterns, Alembic migrations, and automated pytest suites.",
            "category": "Workshop",
            "location": "Online / Live Stream",
            "date": today + timedelta(days=12),
            "start_time": time(13, 0),
            "end_time": time(16, 30),
            "capacity": 40,
            "price": Decimal("0.00"),
            "image_url": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80",
        },
        {
            "title": "Indie Acoustic Night at the Rooftop",
            "description": "An intimate evening featuring three local indie acoustic acts, craft beverages, and skyline sunset views.",
            "category": "Music",
            "location": "Austin, TX",
            "date": today + timedelta(days=18),
            "start_time": time(19, 0),
            "end_time": time(22, 30),
            "capacity": 85,
            "price": Decimal("35.00"),
            "image_url": "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
        },
        {
            "title": "AI & Developer Tools Community Meetup",
            "description": "Lightning talks, live demos, and open networking with builders shipping AI-powered developer workflows.",
            "category": "Tech",
            "location": "Seattle, WA",
            "date": today + timedelta(days=21),
            "start_time": time(18, 0),
            "end_time": time(20, 30),
            "capacity": 60,
            "price": Decimal("0.00"),
            "image_url": "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80",
        },
        {
            "title": "Founders & Product Builders Mixer",
            "description": "Connect with early-stage founders, designers, and engineers over coffee and curated roundtable discussions.",
            "category": "Networking",
            "location": "New York, NY",
            "date": today + timedelta(days=26),
            "start_time": time(17, 30),
            "end_time": time(20, 0),
            "capacity": 50,
            "price": Decimal("15.00"),
            "image_url": "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
        },
        {
            "title": "Artisan Street Food & Coffee Tasting",
            "description": "Sample seasonal dishes and single-origin espresso pours from 15 independent chefs and micro-roasters.",
            "category": "Food & Drink",
            "location": "Portland, OR",
            "date": today + timedelta(days=32),
            "start_time": time(11, 0),
            "end_time": time(15, 0),
            "capacity": 150,
            "price": Decimal("25.00"),
            "image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80",
        },
    ]

    created_events: list[Event] = []
    events_inserted = 0
    for spec in sample_events:
        existing_event = db.scalar(
            select(Event).where(
                Event.organizer_id == organizer.id,
                Event.title == spec["title"],
            )
        )
        if existing_event:
            created_events.append(existing_event)
            continue

        event = Event(organizer_id=organizer.id, **spec)
        db.add(event)
        db.flush()
        created_events.append(event)
        events_inserted += 1

    bookings_inserted = 0
    for event in created_events[:2]:
        existing_booking = db.scalar(
            select(Booking).where(
                Booking.user_id == attendee.id,
                Booking.event_id == event.id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
        if not existing_booking:
            db.add(
                Booking(
                    user_id=attendee.id,
                    event_id=event.id,
                    status=BookingStatus.CONFIRMED,
                )
            )
            bookings_inserted += 1

    db.commit()
    return {
        "events_inserted": events_inserted,
        "bookings_inserted": bookings_inserted,
    }


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        summary = seed_database(db)
        print(
            f"Seed complete: {summary['events_inserted']} events inserted, "
            f"{summary['bookings_inserted']} bookings inserted."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
