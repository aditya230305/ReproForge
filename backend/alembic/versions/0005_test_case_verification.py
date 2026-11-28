"""Persist generated test cases and manual verification history.

Revision ID: 0005_test_case_verification
Revises: 0004_knowledge_retrieval
Create Date: 2026-11-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0005_test_case_verification"
down_revision: Union[str, None] = "0004_knowledge_retrieval"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "analysis_test_cases",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("analysis_run_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("test_id", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("language", sa.String(length=20), nullable=False),
        sa.Column("purpose", sa.Text(), nullable=False),
        sa.Column(
            "preconditions",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("input_data", sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column("expected_result", sa.Text(), nullable=False),
        sa.Column("test_code", sa.Text()),
        sa.Column("hypothesis_id", sa.String(length=30)),
        sa.Column(
            "evidence_ids",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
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
            "language IN ('python', 'javascript', 'typescript', 'http')",
            name="ck_analysis_test_cases_language",
        ),
        sa.ForeignKeyConstraint(
            ["analysis_run_id"],
            ["analysis_runs.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "analysis_run_id",
            "test_id",
            name="uq_analysis_test_cases_run_test_id",
        ),
    )
    op.create_index(
        "ix_analysis_test_cases_run_created",
        "analysis_test_cases",
        ["analysis_run_id", "created_at"],
    )
    op.execute(
        """
        WITH generated_cases AS (
            SELECT
                analysis_runs.id AS analysis_run_id,
                analysis_runs.created_at,
                cases.data,
                cases.data->>'test_id' AS test_id,
                ROW_NUMBER() OVER (
                    PARTITION BY analysis_runs.id, cases.data->>'test_id'
                    ORDER BY cases.ordinality
                ) AS duplicate_rank
            FROM analysis_runs
            CROSS JOIN LATERAL jsonb_array_elements(
                CASE
                    WHEN jsonb_typeof(
                        analysis_runs.result->'generated_test_cases'
                    ) = 'array'
                    THEN analysis_runs.result->'generated_test_cases'
                    ELSE '[]'::jsonb
                END
            ) WITH ORDINALITY AS cases(data, ordinality)
            WHERE analysis_runs.status = 'completed'
                AND analysis_runs.result IS NOT NULL
        )
        INSERT INTO analysis_test_cases (
            id,
            analysis_run_id,
            test_id,
            title,
            language,
            purpose,
            preconditions,
            input_data,
            expected_result,
            test_code,
            hypothesis_id,
            evidence_ids,
            created_at,
            updated_at
        )
        SELECT
            gen_random_uuid(),
            analysis_run_id,
            test_id,
            data->>'title',
            data->>'language',
            data->>'purpose',
            CASE
                WHEN jsonb_typeof(data->'preconditions') = 'array'
                THEN data->'preconditions'
                ELSE '[]'::jsonb
            END,
            COALESCE(data->>'input_data', ''),
            data->>'expected_result',
            data->>'test_code',
            data->>'hypothesis_id',
            CASE
                WHEN jsonb_typeof(data->'evidence_ids') = 'array'
                THEN data->'evidence_ids'
                ELSE '[]'::jsonb
            END,
            created_at,
            created_at
        FROM generated_cases
        WHERE duplicate_rank = 1
            AND test_id IS NOT NULL
            AND length(test_id) BETWEEN 1 AND 40
            AND data->>'title' IS NOT NULL
            AND data->>'language' IN ('python', 'javascript', 'typescript', 'http')
            AND data->>'purpose' IS NOT NULL
            AND data->>'expected_result' IS NOT NULL
        """
    )

    op.create_table(
        "test_case_verifications",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("test_case_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("verified_by_user_id", postgresql.UUID(as_uuid=True)),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("notes", sa.Text()),
        sa.Column("environment_summary", sa.String(length=2000)),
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
            "status IN ('passed', 'failed', 'blocked', 'not_run')",
            name="ck_test_case_verifications_status",
        ),
        sa.ForeignKeyConstraint(
            ["test_case_id"],
            ["analysis_test_cases.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["verified_by_user_id"],
            ["users.id"],
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_test_case_verifications_case_created",
        "test_case_verifications",
        ["test_case_id", "created_at"],
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM test_case_verifications)
                OR EXISTS (SELECT 1 FROM analysis_test_cases) THEN
                RAISE EXCEPTION
                    'Cannot downgrade: generated test cases or verification history exist';
            END IF;
        END;
        $$
        """
    )
    op.drop_index(
        "ix_test_case_verifications_case_created",
        table_name="test_case_verifications",
    )
    op.drop_table("test_case_verifications")
    op.drop_index(
        "ix_analysis_test_cases_run_created",
        table_name="analysis_test_cases",
    )
    op.drop_table("analysis_test_cases")
