"""Initial schema for users, events, and bookings

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-07 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())
    is_postgres = bind.dialect.name == "postgresql"

    if is_postgres:
        user_role_enum = postgresql.ENUM(
            "attendee", "organizer", name="user_role", create_type=False
        )
        booking_status_enum = postgresql.ENUM(
            "confirmed", "cancelled", name="booking_status", create_type=False
        )
        user_role_enum.create(bind, checkfirst=True)
        booking_status_enum.create(bind, checkfirst=True)
    else:
        user_role_enum = sa.Enum("attendee", "organizer", name="user_role")
        booking_status_enum = sa.Enum("confirmed", "cancelled", name="booking_status")

    if "users" not in existing_tables:
        op.create_table(
            "users",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("name", sa.String(length=120), nullable=False),
            sa.Column("email", sa.String(length=255), nullable=False),
            sa.Column("password_hash", sa.String(length=255), nullable=False),
            sa.Column(
                "role",
                user_role_enum,
                nullable=False,
                server_default="attendee",
            ),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
        )
        op.create_index("ix_users_email", "users", ["email"], unique=True)

    if "events" not in existing_tables:
        op.create_table(
            "events",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("title", sa.String(length=200), nullable=False),
            sa.Column("description", sa.Text(), nullable=False),
            sa.Column("category", sa.String(length=80), nullable=False),
            sa.Column("location", sa.String(length=255), nullable=False),
            sa.Column("date", sa.Date(), nullable=False),
            sa.Column("start_time", sa.Time(), nullable=False),
            sa.Column("end_time", sa.Time(), nullable=False),
            sa.Column("capacity", sa.Integer(), nullable=False),
            sa.Column("price", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
            sa.Column("image_url", sa.String(length=500), nullable=True),
            sa.Column(
                "organizer_id",
                sa.Integer(),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
        )
        op.create_index("ix_events_title", "events", ["title"])
        op.create_index("ix_events_category", "events", ["category"])
        op.create_index("ix_events_date", "events", ["date"])
        op.create_index("ix_events_organizer_id", "events", ["organizer_id"])

    if "bookings" not in existing_tables:
        op.create_table(
            "bookings",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column(
                "user_id",
                sa.Integer(),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "event_id",
                sa.Integer(),
                sa.ForeignKey("events.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "booking_date",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
            sa.Column(
                "status",
                booking_status_enum,
                nullable=False,
                server_default="confirmed",
            ),
        )
        op.create_index("ix_bookings_user_id", "bookings", ["user_id"])
        op.create_index("ix_bookings_event_id", "bookings", ["event_id"])


def downgrade() -> None:
    op.drop_table("bookings")
    op.drop_table("events")
    op.drop_table("users")
    sa.Enum(name="booking_status").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="user_role").drop(op.get_bind(), checkfirst=True)
