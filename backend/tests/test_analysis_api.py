from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql

from app.api.deps.analysis import get_analysis_provider
from app.api.deps.auth import get_current_user
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import (
    get_workspace_membership,
)
from app.db.models import AnalysisRun, Investigation, WorkspaceMembership
from app.schemas.analysis import GeneratedTestCase, KnowledgeReference
from app.schemas.knowledge import KnowledgeSearchResult
from app.db.session import get_db_session
from app.main import app
from app.services.ai.exceptions import (
    AnalysisProviderRateLimited,
    AnalysisProviderTimeout,
    AnalysisProviderUnavailable,
)
from tests.helpers import (
    fake_session,
    make_analysis_result,
    make_evidence,
    make_investigation,
    make_membership,
    make_user,
    make_workspace,
    override_database,
)


class StubProvider:
    name = "test-provider"
    model = "test-model"

    def __init__(self, *, result=None, error: Exception | None = None) -> None:
        self.result = result
        self.error = error
        self.calls = 0
        self.context = None

    async def analyze(self, context):
        self.calls += 1
        self.context = context
        if self.error is not None:
            raise self.error
        return self.result


def _set_analysis_access(
    session,
    investigation: Investigation,
    membership: WorkspaceMembership,
    provider: StubProvider,
) -> None:
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_current_user] = lambda: membership.user
    app.dependency_overrides[get_db_session] = override_database(session)
    app.dependency_overrides[get_analysis_provider] = lambda: provider


def _set_evidence_results(session, evidence: list[object]) -> None:
    results = MagicMock()
    results.all.return_value = evidence
    session.scalars = AsyncMock(return_value=results)


def _analysis_url(workspace_id, investigation_id) -> str:
    return (
        f"/api/v1/workspaces/{workspace_id}/investigations/{investigation_id}"
    )


def test_analyze_persists_structured_result_and_exact_evidence_references(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(result=make_analysis_result(str(evidence.id)))
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "completed"
    assert body["provider"] == "test-provider"
    assert body["model"] == "test-model"
    assert body["evidence_ids"] == [str(evidence.id)]
    assert body["result"]["observed_facts"][0]["evidence_ids"] == [
        str(evidence.id)
    ]
    assert added[0].result == body["result"]
    assert provider.context.evidence[0].id == evidence.id
    assert session.commit.await_count == 2


def test_analysis_rejects_empty_or_unusable_evidence(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(
        investigation,
        content=None,
        metadata={},
        source=None,
        title=None,
    )
    provider = StubProvider(result=make_analysis_result())
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 422
    assert response.json()["detail"].startswith("Add non-empty text")
    assert provider.calls == 0
    assert not added


def test_analysis_rejects_when_investigation_has_no_evidence(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    provider = StubProvider(result=make_analysis_result())
    session, added = fake_session()
    _set_evidence_results(session, [])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 422
    assert provider.calls == 0
    assert not added


def test_missing_investigation_is_not_analyzed(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    provider = StubProvider(result=make_analysis_result())
    session, _ = fake_session()
    session.scalar.side_effect = [membership, None]
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)
    app.dependency_overrides[get_analysis_provider] = lambda: provider

    response = api_client.post(
        f"{_analysis_url(workspace.id, uuid4())}/analyze"
    )

    assert response.status_code == 404
    assert provider.calls == 0
    session.scalars.assert_not_awaited()


def test_workspace_mismatch_is_not_analyzed(api_client: TestClient) -> None:
    user = make_user()
    workspace_a = make_workspace(user, "A")
    workspace_b = make_workspace(user, "B")
    investigation_a = make_investigation(workspace_a, user)
    membership_b = make_membership(user, workspace_b)
    provider = StubProvider(result=make_analysis_result())
    session, _ = fake_session()
    session.scalar.side_effect = [membership_b, None]
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)
    app.dependency_overrides[get_analysis_provider] = lambda: provider

    response = api_client.post(
        f"{_analysis_url(workspace_b.id, investigation_a.id)}/analyze"
    )

    assert response.status_code == 404
    assert provider.calls == 0
    assert session.scalar.await_count == 2
    session.scalars.assert_not_awaited()


def test_viewer_cannot_analyze_workspace_investigation(api_client: TestClient) -> None:
    owner = make_user("Workspace Owner")
    user = make_user("Read Only User")
    workspace = make_workspace(owner)
    investigation = make_investigation(workspace, owner)
    membership = make_membership(user, workspace, "viewer")
    provider = StubProvider(result=make_analysis_result())
    session, added = fake_session()
    _set_evidence_results(session, [make_evidence(investigation)])
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)
    app.dependency_overrides[get_analysis_provider] = lambda: provider

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 403
    assert provider.calls == 0
    assert not added


def test_analysis_requires_authentication(api_client: TestClient) -> None:
    response = api_client.post(
        f"{_analysis_url(uuid4(), uuid4())}/analyze"
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    ("provider_error", "status_code", "error_code"),
    [
        (AnalysisProviderUnavailable(), 503, "provider_unavailable"),
        (AnalysisProviderTimeout(), 504, "provider_timeout"),
        (AnalysisProviderRateLimited(), 429, "provider_rate_limited"),
    ],
)
def test_provider_failures_are_safe_and_saved_without_results(
    api_client: TestClient,
    provider_error: Exception,
    status_code: int,
    error_code: str,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(error=provider_error)
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == status_code
    assert response.json()["detail"] == provider_error.public_message
    assert added[0].status == "failed"
    assert added[0].result is None
    assert added[0].error_code == error_code
    assert added[0].error_message == provider_error.public_message
    assert provider.calls == 1


def test_malformed_provider_result_is_failed_and_not_persisted_as_report(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(result={"executive_summary": {"observed_problem": "x"}})
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 502
    assert added[0].status == "failed"
    assert added[0].result is None
    assert added[0].error_code == "invalid_provider_response"


def test_unknown_evidence_reference_is_rejected_and_saved_as_failed(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(result=make_analysis_result(str(uuid4())))
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 502
    assert added[0].status == "failed"
    assert added[0].error_code == "invalid_provider_response"
    assert added[0].result is None


def test_analysis_input_size_is_limited_before_calling_provider(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation, content="x" * 100)
    provider = StubProvider(result=make_analysis_result(str(evidence.id)))
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)
    monkeypatch.setattr(
        "app.services.ai.analysis.settings.GEMINI_MAX_INPUT_BYTES",
        1,
    )

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 413
    assert provider.calls == 0
    assert not added


def test_analysis_retrieves_workspace_knowledge_and_validates_chunk_citations(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    chunk_id = uuid4()
    provider_result = make_analysis_result(str(evidence.id)).model_copy(
        update={
            "knowledge_references": [
                KnowledgeReference(chunk_id=str(chunk_id), relevance="Matches the log.")
            ]
        }
    )
    provider = StubProvider(result=provider_result)
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    async def retrieve(_session, _workspace_id, _query):
        return (
            "retrieved",
            [
                KnowledgeSearchResult(
                    chunk_id=chunk_id,
                    document_id=uuid4(),
                    filename="runbook.md",
                    content="Check service dependency health.",
                    similarity=0.82,
                    position=3,
                )
            ],
        )

    monkeypatch.setattr(
        "app.services.ai.analysis.retrieve_for_analysis",
        retrieve,
    )
    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 201
    assert provider.context.knowledge[0].chunk_id == chunk_id
    assert response.json()["knowledge_retrieval_status"] == "retrieved"
    assert response.json()["knowledge_sources"][0]["chunk_id"] == str(chunk_id)
    assert added[0].result["knowledge_references"][0]["chunk_id"] == str(chunk_id)


def test_generated_test_cases_are_saved_as_suggestions_only(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    generated_case = GeneratedTestCase(
        test_id="T1",
        title="Check startup dependency",
        language="http",
        purpose="Confirm the dependency health endpoint is available.",
        preconditions=["Use a non-production test environment."],
        input_data="GET /health",
        expected_result="The endpoint returns a successful response.",
        test_code=None,
        hypothesis_id="H1",
        evidence_ids=[str(evidence.id)],
    )
    provider = StubProvider(
        result=make_analysis_result(str(evidence.id)).model_copy(
            update={"generated_test_cases": [generated_case]}
        )
    )
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 201
    assert response.json()["result"]["generated_test_cases"][0]["test_id"] == "T1"
    assert len(added) == 2
    assert added[1].test_id == "T1"
    assert added[1].analysis_run_id == added[0].id
    assert added[1].test_code is None


def test_analysis_continues_with_explicit_limitation_when_knowledge_is_unavailable(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(result=make_analysis_result(str(evidence.id)))
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    async def unavailable(*_args):
        from app.services.knowledge.exceptions import EmbeddingUnavailable

        raise EmbeddingUnavailable()

    monkeypatch.setattr(
        "app.services.ai.analysis.retrieve_for_analysis",
        unavailable,
    )
    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 201
    assert response.json()["knowledge_retrieval_status"] == "unavailable"
    assert any(
        "retrieval was unavailable"
        in limitation.lower()
        for limitation in response.json()["result"]["overall_assessment"]["limitations"]
    )
    session.rollback.assert_not_awaited()
    assert added[0].knowledge_sources == []


def test_analysis_rate_limit_prevents_provider_call(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    provider = StubProvider(result=make_analysis_result())
    session, added = fake_session()
    session.scalar.side_effect = [user.id, 20]
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)

    response = api_client.post(
        f"{_analysis_url(workspace.id, investigation.id)}/analyze"
    )

    assert response.status_code == 429
    assert response.json()["detail"].startswith("The workspace analysis request limit")
    assert provider.calls == 0
    assert not added


def test_analysis_attempts_create_distinct_history_records(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    provider = StubProvider(result=make_analysis_result(str(evidence.id)))
    session, added = fake_session()
    _set_evidence_results(session, [evidence])
    _set_analysis_access(session, investigation, make_membership(user, workspace), provider)
    url = f"{_analysis_url(workspace.id, investigation.id)}/analyze"

    first = api_client.post(url)
    second = api_client.post(url)

    assert first.status_code == second.status_code == 201
    assert len(added) == 2
    assert all(run.status == "completed" for run in added)
    assert added[0].id != added[1].id
    assert provider.calls == 2


def test_analysis_history_is_scoped_and_ordered(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace)
    now = datetime.now(timezone.utc)
    old_run = AnalysisRun(
        id=uuid4(),
        investigation_id=investigation.id,
        status="failed",
        provider="gemini",
        model="gemini-3.5-flash-lite",
        evidence_ids=[],
        knowledge_retrieval_status="not_attempted",
        knowledge_sources=[],
        result=None,
        error_code="provider_timeout",
        error_message="Gemini analysis timed out. Try again later.",
        created_at=now,
        updated_at=now,
    )
    new_run = AnalysisRun(
        id=uuid4(),
        investigation_id=investigation.id,
        status="completed",
        provider="gemini",
        model="gemini-3.5-flash-lite",
        evidence_ids=[],
        knowledge_retrieval_status="no_sources",
        knowledge_sources=[],
        result=make_analysis_result().model_dump(mode="json"),
        error_code=None,
        error_message=None,
        created_at=now + timedelta(seconds=1),
        updated_at=now + timedelta(seconds=1),
    )
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [new_run, old_run]
    session.scalars = AsyncMock(return_value=results)
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"{_analysis_url(workspace.id, investigation.id)}/analyses",
        params={"limit": 4, "offset": 1},
    )

    statement = session.scalars.await_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())
    assert response.status_code == 200
    assert [item["status"] for item in response.json()] == ["completed", "failed"]
    assert "analysis_runs.investigation_id" in str(compiled)
    assert "ORDER BY analysis_runs.created_at DESC, analysis_runs.id DESC" in str(
        compiled
    )
    assert {investigation.id, 4, 1} <= set(compiled.params.values())


def test_analysis_history_hides_inaccessible_investigation(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    session, _ = fake_session()
    session.scalar.side_effect = [membership, None]
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"{_analysis_url(workspace.id, uuid4())}/analyses"
    )

    assert response.status_code == 404
    session.scalars.assert_not_awaited()


def test_analysis_history_pagination_is_bounded(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace)
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_current_user] = lambda: user
    session, _ = fake_session()
    app.dependency_overrides[get_db_session] = override_database(session)

    assert (
        api_client.get(
            f"{_analysis_url(workspace.id, investigation.id)}/analyses",
            params={"limit": 51},
        ).status_code
        == 422
    )
