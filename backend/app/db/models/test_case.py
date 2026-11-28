from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    JSON,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.db.models.analysis import AnalysisRun
    from app.db.models.user import User


class AnalysisTestCase(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "analysis_test_cases"
    __table_args__ = (
        UniqueConstraint(
            "analysis_run_id",
            "test_id",
            name="uq_analysis_test_cases_run_test_id",
        ),
        CheckConstraint(
            "language IN ('python', 'javascript', 'typescript', 'http')",
            name="ck_analysis_test_cases_language",
        ),
        Index(
            "ix_analysis_test_cases_run_created",
            "analysis_run_id",
            "created_at",
        ),
    )

    analysis_run_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("analysis_runs.id", ondelete="CASCADE"),
        nullable=False,
    )
    test_id: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    language: Mapped[str] = mapped_column(String(20), nullable=False)
    purpose: Mapped[str] = mapped_column(Text, nullable=False)
    preconditions: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    input_data: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
        server_default=text("''"),
    )
    expected_result: Mapped[str] = mapped_column(Text, nullable=False)
    test_code: Mapped[str | None] = mapped_column(Text)
    hypothesis_id: Mapped[str | None] = mapped_column(String(30))
    evidence_ids: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )

    analysis_run: Mapped[AnalysisRun] = relationship(back_populates="test_cases")
    verifications: Mapped[list[TestCaseVerification]] = relationship(
        back_populates="test_case",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class TestCaseVerification(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "test_case_verifications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('passed', 'failed', 'blocked', 'not_run')",
            name="ck_test_case_verifications_status",
        ),
        Index(
            "ix_test_case_verifications_case_created",
            "test_case_id",
            "created_at",
        ),
    )

    test_case_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("analysis_test_cases.id", ondelete="CASCADE"),
        nullable=False,
    )
    verified_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)
    environment_summary: Mapped[str | None] = mapped_column(String(2000))

    test_case: Mapped[AnalysisTestCase] = relationship(
        back_populates="verifications"
    )
    verified_by: Mapped[User | None] = relationship()
