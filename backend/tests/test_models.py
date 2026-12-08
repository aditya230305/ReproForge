from sqlalchemy import CheckConstraint, ForeignKeyConstraint, UniqueConstraint, inspect
from sqlalchemy.dialects import postgresql

from app.db.base import Base
from app.db.models import (
    AnalysisRun,
    AnalysisTestCase,
    Evidence,
    Investigation,
    KnowledgeChunk,
    KnowledgeDocument,
    TestCaseVerification as VerificationModel,
    User,
    Workspace,
    WorkspaceMembership,
)


def test_core_models_register_expected_tables() -> None:
    assert set(Base.metadata.tables) == {
        "users",
        "workspaces",
        "workspace_memberships",
        "investigations",
        "evidence",
        "analysis_runs",
        "knowledge_documents",
        "knowledge_chunks",
        "analysis_test_cases",
        "test_case_verifications",
    }


def test_model_relationships_are_configured() -> None:
    assert inspect(Workspace).relationships["owner"].mapper.class_ is User
    assert (
        inspect(WorkspaceMembership).relationships["workspace"].mapper.class_
        is Workspace
    )
    assert (
        inspect(Investigation).relationships["created_by"].mapper.class_ is User
    )
    assert (
        inspect(Evidence).relationships["investigation"].mapper.class_
        is Investigation
    )
    assert (
        inspect(AnalysisRun).relationships["investigation"].mapper.class_
        is Investigation
    )
    assert (
        inspect(KnowledgeDocument).relationships["chunks"].mapper.class_
        is KnowledgeChunk
    )
    assert (
        inspect(KnowledgeChunk).relationships["document"].mapper.class_
        is KnowledgeDocument
    )
    assert (
        inspect(AnalysisRun).relationships["test_cases"].mapper.class_
        is AnalysisTestCase
    )
    assert (
        inspect(AnalysisTestCase).relationships["verifications"].mapper.class_
        is VerificationModel
    )


def test_constraints_and_file_storage_fields_are_present() -> None:
    membership_constraints = {
        constraint.name
        for constraint in WorkspaceMembership.__table__.constraints
        if isinstance(constraint, (CheckConstraint, UniqueConstraint))
    }
    evidence_constraints = {
        constraint.name
        for constraint in Evidence.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    workspace_foreign_keys = [
        constraint
        for constraint in Workspace.__table__.constraints
        if isinstance(constraint, ForeignKeyConstraint)
    ]

    assert "uq_workspace_memberships_user_workspace" in membership_constraints
    assert "ck_workspace_memberships_role" in membership_constraints
    assert "ck_evidence_content_or_storage_key" not in evidence_constraints
    assert {column.name for column in Evidence.__table__.columns} >= {
        "content",
        "storage_key",
        "metadata",
        "title",
        "source",
    }
    assert any(
        foreign_key.ondelete == "CASCADE"
        and foreign_key.column.table.name == "investigations"
        for constraint in Evidence.__table__.constraints
        if isinstance(constraint, ForeignKeyConstraint)
        for foreign_key in constraint.elements
    )
    assert any(
        foreign_key.ondelete == "RESTRICT"
        for constraint in workspace_foreign_keys
        for foreign_key in constraint.elements
    )


def test_analysis_runs_preserve_history_and_prevent_concurrent_runs() -> None:
    analysis_constraints = {
        constraint.name
        for constraint in AnalysisRun.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    active_index = next(
        index
        for index in AnalysisRun.__table__.indexes
        if index.name == "uq_analysis_runs_active_investigation"
    )

    assert analysis_constraints == {
        "ck_analysis_runs_status",
        "ck_analysis_runs_result_status",
        "ck_analysis_runs_knowledge_retrieval_status",
    }
    assert active_index.unique is True
    assert "status = 'running'" in str(active_index.dialect_options["postgresql"]["where"])
    assert AnalysisRun.__table__.c.result.nullable is True
    postgres_result_type = AnalysisRun.__table__.c.result.type.dialect_impl(
        postgresql.dialect()
    )
    assert postgres_result_type.none_as_null is True
    assert AnalysisRun.__table__.c.evidence_ids.nullable is False


def test_knowledge_chunks_are_bound_to_their_document_workspace() -> None:
    composite_foreign_keys = [
        constraint
        for constraint in KnowledgeChunk.__table__.constraints
        if isinstance(constraint, ForeignKeyConstraint)
        and len(constraint.elements) == 2
    ]

    assert len(composite_foreign_keys) == 1
    assert [
        foreign_key.column.name
        for foreign_key in composite_foreign_keys[0].elements
    ] == ["workspace_id", "id"]
