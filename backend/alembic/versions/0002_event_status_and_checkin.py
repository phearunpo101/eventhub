"""Add event status and booking quantity, ticket code, and check-in columns

Revision ID: 0002_event_status_and_checkin
Revises: 0001_initial_schema
Create Date: 2026-12-15 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0002_event_status_and_checkin"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    is_postgres = bind.dialect.name == "postgresql"

    if is_postgres:
        event_status_enum = postgresql.ENUM(
            "draft", "published", "cancelled", name="event_status", create_type=False
        )
        event_status_enum.create(bind, checkfirst=True)
    else:
        event_status_enum = sa.Enum("draft", "published", "cancelled", name="event_status")

    event_columns = {col["name"] for col in inspector.get_columns("events")}
    if "status" not in event_columns:
        op.add_column(
            "events",
            sa.Column(
                "status",
                event_status_enum,
                nullable=False,
                server_default="published",
            ),
        )
        op.create_index("ix_events_status", "events", ["status"])

    booking_columns = {col["name"] for col in inspector.get_columns("bookings")}
    if "quantity" not in booking_columns:
        op.add_column(
            "bookings",
            sa.Column("quantity", sa.Integer(), nullable=False, server_default="1"),
        )
    if "ticket_code" not in booking_columns:
        op.add_column(
            "bookings",
            sa.Column("ticket_code", sa.String(length=32), nullable=True),
        )
        op.create_index("ix_bookings_ticket_code", "bookings", ["ticket_code"], unique=True)
    if "checked_in_at" not in booking_columns:
        op.add_column(
            "bookings",
            sa.Column("checked_in_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade() -> None:
    op.drop_column("bookings", "checked_in_at")
    op.drop_index("ix_bookings_ticket_code", table_name="bookings")
    op.drop_column("bookings", "ticket_code")
    op.drop_column("bookings", "quantity")
    op.drop_index("ix_events_status", table_name="events")
    op.drop_column("events", "status")
    sa.Enum(name="event_status").drop(op.get_bind(), checkfirst=True)
