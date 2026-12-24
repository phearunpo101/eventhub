"""Add promo_codes table and booking promo/total_paid columns

Revision ID: 0006_promo_codes_and_booking_totals
Revises: 0005_notifications
Create Date: 2026-12-24 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0006_promo_codes_and_booking_totals"
down_revision: Union[str, None] = "0005_notifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if "promo_codes" not in existing_tables:
        op.create_table(
            "promo_codes",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column(
                "event_id",
                sa.Integer(),
                sa.ForeignKey("events.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("code", sa.String(length=40), nullable=False),
            sa.Column("discount_percent", sa.Integer(), nullable=False),
            sa.Column("max_uses", sa.Integer(), nullable=True),
            sa.Column("used_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
            sa.UniqueConstraint("event_id", "code", name="uq_promo_event_code"),
            sa.CheckConstraint(
                "discount_percent >= 1 AND discount_percent <= 100",
                name="ck_promo_discount_range",
            ),
        )
        op.create_index("ix_promo_codes_event_id", "promo_codes", ["event_id"])
        op.create_index("ix_promo_codes_code", "promo_codes", ["code"])

    booking_cols = {col["name"] for col in inspector.get_columns("bookings")}
    if "promo_code_used" not in booking_cols:
        op.add_column(
            "bookings",
            sa.Column("promo_code_used", sa.String(length=40), nullable=True),
        )
    if "total_paid" not in booking_cols:
        op.add_column(
            "bookings",
            sa.Column("total_paid", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        )


def downgrade() -> None:
    op.drop_column("bookings", "total_paid")
    op.drop_column("bookings", "promo_code_used")
    op.drop_table("promo_codes")
