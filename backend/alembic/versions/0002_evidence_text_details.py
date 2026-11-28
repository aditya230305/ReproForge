"""Add text evidence details and allow optional content.

Revision ID: 0002_evidence_text_details
Revises: 0001_core_models
Create Date: 2026-11-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_evidence_text_details"
down_revision: Union[str, None] = "0001_core_models"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("evidence", sa.Column("title", sa.String(length=200), nullable=True))
    op.add_column("evidence", sa.Column("source", sa.String(length=2000), nullable=True))
    op.drop_constraint(
        "ck_evidence_content_or_storage_key",
        "evidence",
        type_="check",
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM evidence
                WHERE content IS NULL AND storage_key IS NULL
            ) THEN
                RAISE EXCEPTION
                    'Cannot downgrade: evidence without content or storage_key exists';
            END IF;
        END;
        $$
        """
    )
    op.create_check_constraint(
        "ck_evidence_content_or_storage_key",
        "evidence",
        "content IS NOT NULL OR storage_key IS NOT NULL",
    )
    op.drop_column("evidence", "source")
    op.drop_column("evidence", "title")
