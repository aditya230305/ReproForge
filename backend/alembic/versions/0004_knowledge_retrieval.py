"""Add workspace knowledge documents and vector retrieval metadata.

Revision ID: 0004_knowledge_retrieval
Revises: 0003_analysis_runs
Create Date: 2026-11-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects import postgresql

revision: str = "0004_knowledge_retrieval"
down_revision: Union[str, None] = "0003_analysis_runs"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.add_column(
        "analysis_runs",
        sa.Column("requested_by_user_id", postgresql.UUID(as_uuid=True)),
    )
    op.add_column(
        "analysis_runs",
        sa.Column(
            "knowledge_retrieval_status",
            sa.String(length=20),
            server_default=sa.text("'not_attempted'"),
            nullable=False,
        ),
    )
    op.add_column(
        "analysis_runs",
        sa.Column(
            "knowledge_sources",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
    )
    op.create_foreign_key(
        "fk_analysis_runs_requested_by_user_id_users",
        "analysis_runs",
        "users",
        ["requested_by_user_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_check_constraint(
        "ck_analysis_runs_knowledge_retrieval_status",
        "analysis_runs",
        "knowledge_retrieval_status IN "
        "('not_attempted', 'no_sources', 'no_matches', 'retrieved', 'unavailable')",
    )
    op.create_index(
        "ix_analysis_runs_requested_by_created",
        "analysis_runs",
        ["requested_by_user_id", "created_at"],
    )

    op.create_table(
        "knowledge_documents",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("workspace_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("uploaded_by_user_id", postgresql.UUID(as_uuid=True)),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("content_type", sa.String(length=100), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("content_hash", sa.String(length=64), nullable=False),
        sa.Column(
            "extracted_characters",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "chunk_count",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.String(length=20),
            server_default=sa.text("'processing'"),
            nullable=False,
        ),
        sa.Column("failure_code", sa.String(length=80)),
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
            "status IN ('processing', 'ready', 'failed')",
            name="ck_knowledge_documents_status",
        ),
        sa.CheckConstraint("file_size > 0", name="ck_knowledge_documents_file_size"),
        sa.ForeignKeyConstraint(
            ["workspace_id"],
            ["workspaces.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["uploaded_by_user_id"],
            ["users.id"],
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "workspace_id",
            "content_hash",
            name="uq_knowledge_documents_workspace_hash",
        ),
        sa.UniqueConstraint(
            "workspace_id",
            "id",
            name="uq_knowledge_documents_workspace_id",
        ),
    )
    op.create_index(
        "ix_knowledge_documents_workspace_created",
        "knowledge_documents",
        ["workspace_id", "created_at"],
    )
    op.create_index(
        "ix_knowledge_documents_workspace_status",
        "knowledge_documents",
        ["workspace_id", "status"],
    )

    op.create_table(
        "knowledge_chunks",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("workspace_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("document_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("token_count", sa.Integer(), nullable=False),
        sa.Column(
            "metadata",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column("embedding", Vector(384), nullable=False),
        sa.CheckConstraint("position >= 0", name="ck_knowledge_chunks_position"),
        sa.CheckConstraint("token_count > 0", name="ck_knowledge_chunks_token_count"),
        sa.ForeignKeyConstraint(
            ["workspace_id"],
            ["workspaces.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["workspace_id", "document_id"],
            [
                "knowledge_documents.workspace_id",
                "knowledge_documents.id",
            ],
            ondelete="CASCADE",
            name="fk_knowledge_chunks_workspace_document",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "document_id",
            "position",
            name="uq_knowledge_chunks_document_position",
        ),
    )
    op.create_index(
        "ix_knowledge_chunks_workspace_document",
        "knowledge_chunks",
        ["workspace_id", "document_id"],
    )
    op.create_index(
        "ix_knowledge_chunks_embedding_hnsw",
        "knowledge_chunks",
        ["embedding"],
        postgresql_using="hnsw",
        postgresql_ops={"embedding": "vector_cosine_ops"},
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM knowledge_documents) THEN
                RAISE EXCEPTION
                    'Cannot downgrade: knowledge documents and embeddings exist';
            END IF;
        END;
        $$
        """
    )
    op.drop_index("ix_knowledge_chunks_embedding_hnsw", table_name="knowledge_chunks")
    op.drop_index(
        "ix_knowledge_chunks_workspace_document",
        table_name="knowledge_chunks",
    )
    op.drop_table("knowledge_chunks")
    op.drop_index(
        "ix_knowledge_documents_workspace_status",
        table_name="knowledge_documents",
    )
    op.drop_index(
        "ix_knowledge_documents_workspace_created",
        table_name="knowledge_documents",
    )
    op.drop_table("knowledge_documents")
    op.drop_index("ix_analysis_runs_requested_by_created", table_name="analysis_runs")
    op.drop_constraint(
        "ck_analysis_runs_knowledge_retrieval_status",
        "analysis_runs",
        type_="check",
    )
    op.drop_constraint(
        "fk_analysis_runs_requested_by_user_id_users",
        "analysis_runs",
        type_="foreignkey",
    )
    op.drop_column("analysis_runs", "knowledge_sources")
    op.drop_column("analysis_runs", "knowledge_retrieval_status")
    op.drop_column("analysis_runs", "requested_by_user_id")
