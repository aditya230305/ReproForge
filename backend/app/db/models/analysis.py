from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, JSON, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.db.models.investigation import Investigation
    from app.db.models.test_case import AnalysisTestCase
    from app.db.models.user import User


class AnalysisRun(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "analysis_runs"
    __table_args__ = (
        CheckConstraint(
            "status IN ('running', 'completed', 'failed')",
            name="ck_analysis_runs_status",
        ),
        CheckConstraint(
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
        CheckConstraint(
            "knowledge_retrieval_status IN "
            "('not_attempted', 'no_sources', 'no_matches', 'retrieved', 'unavailable')",
            name="ck_analysis_runs_knowledge_retrieval_status",
        ),
        Index(
            "ix_analysis_runs_investigation_created",
            "investigation_id",
            "created_at",
        ),
        Index(
            "ix_analysis_runs_requested_by_created",
            "requested_by_user_id",
            "created_at",
        ),
        Index(
            "uq_analysis_runs_active_investigation",
            "investigation_id",
            unique=True,
            postgresql_where=text("status = 'running'"),
        ),
    )

    investigation_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("investigations.id", ondelete="CASCADE"),
        nullable=False,
    )
    requested_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="running",
        server_default="running",
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(120), nullable=False)
    evidence_ids: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    knowledge_retrieval_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="not_attempted",
        server_default="not_attempted",
    )
    knowledge_sources: Mapped[list[dict[str, object]]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    result: Mapped[dict[str, object] | None] = mapped_column(
        JSON(none_as_null=True).with_variant(
            JSONB(none_as_null=True), "postgresql"
        ),
    )
    error_code: Mapped[str | None] = mapped_column(String(80))
    error_message: Mapped[str | None] = mapped_column(Text)

    investigation: Mapped[Investigation] = relationship(
        back_populates="analysis_runs"
    )
    requested_by: Mapped[User | None] = relationship()
    test_cases: Mapped[list[AnalysisTestCase]] = relationship(
        back_populates="analysis_run",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
