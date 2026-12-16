"""Add waitlist_entries and favorite_events tables

Revision ID: 0003_waitlist_and_favorites
Revises: 0002_event_status_and_checkin
Create Date: 2026-12-16 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_waitlist_and_favorites"
down_revision: Union[str, None] = "0002_event_status_and_checkin"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    existing_tables = set(sa.inspect(bind).get_table_names())

    if "waitlist_entries" not in existing_tables:
        op.create_table(
            "waitlist_entries",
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
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
            sa.UniqueConstraint("user_id", "event_id", name="uq_waitlist_user_event"),
        )
        op.create_index("ix_waitlist_entries_user_id", "waitlist_entries", ["user_id"])
        op.create_index("ix_waitlist_entries_event_id", "waitlist_entries", ["event_id"])

    if "favorite_events" not in existing_tables:
        op.create_table(
            "favorite_events",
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
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
            sa.UniqueConstraint("user_id", "event_id", name="uq_favorite_user_event"),
        )
        op.create_index("ix_favorite_events_user_id", "favorite_events", ["user_id"])
        op.create_index("ix_favorite_events_event_id", "favorite_events", ["event_id"])


def downgrade() -> None:
    op.drop_table("favorite_events")
    op.drop_table("waitlist_entries")
