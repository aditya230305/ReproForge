"""Persist investigation analysis attempts and results.

Revision ID: 0003_analysis_runs
Revises: 0002_evidence_text_details
Create Date: 2026-11-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0003_analysis_runs"
down_revision: Union[str, None] = "0002_evidence_text_details"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "analysis_runs",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("investigation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "status",
            sa.String(length=20),
            server_default=sa.text("'running'"),
            nullable=False,
        ),
        sa.Column("provider", sa.String(length=50), nullable=False),
        sa.Column("model", sa.String(length=120), nullable=False),
        sa.Column(
            "evidence_ids",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("result", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("error_code", sa.String(length=80), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "status IN ('running', 'completed', 'failed')",
            name="ck_analysis_runs_status",
        ),
        sa.CheckConstraint(
            """
            (status = 'completed' AND result IS NOT NULL
                AND error_code IS NULL AND error_message IS NULL)
            OR (status = 'failed' AND result IS NULL
                AND error_code IS NOT NULL AND error_message IS NOT NULL)
            OR (status = 'running' AND result IS NULL
                AND error_code IS NULL AND error_message IS NULL)
            """,
            name="ck_analysis_runs_result_status",
        ),
        sa.ForeignKeyConstraint(
            ["investigation_id"],
            ["investigations.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_analysis_runs_investigation_created",
        "analysis_runs",
        ["investigation_id", "created_at"],
        unique=False,
    )
    op.create_index(
        "uq_analysis_runs_active_investigation",
        "analysis_runs",
        ["investigation_id"],
        unique=True,
        postgresql_where=sa.text("status = 'running'"),
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM analysis_runs) THEN
                RAISE EXCEPTION
                    'Cannot downgrade: analysis history exists and must be preserved';
            END IF;
        END;
        $$
        """
    )
    op.drop_index(
        "uq_analysis_runs_active_investigation",
        table_name="analysis_runs",
    )
    op.drop_index(
        "ix_analysis_runs_investigation_created",
        table_name="analysis_runs",
    )
    op.drop_table("analysis_runs")
