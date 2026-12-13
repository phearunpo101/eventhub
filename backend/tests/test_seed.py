from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.seed import seed_database
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User


def test_seed_database_is_idempotent(db_session: Session) -> None:
    first = seed_database(db_session)
    assert first["events_inserted"] == 6
    assert first["bookings_inserted"] == 2

    # Running a second time should insert zero duplicates
    second = seed_database(db_session)
    assert second["events_inserted"] == 0
    assert second["bookings_inserted"] == 0

    assert db_session.scalar(select(func.count(User.id))) == 2
    assert db_session.scalar(select(func.count(Event.id))) == 6
    assert db_session.scalar(select(func.count(Booking.id))) == 2
