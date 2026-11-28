from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient

from app.api.deps.auth import get_current_user
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import get_workspace_membership
from app.db.models import (
    AnalysisTestCase,
    TestCaseVerification as VerificationModel,
)
from app.db.session import get_db_session
from app.main import app
from tests.helpers import (
    fake_session,
    make_investigation,
    make_membership,
    make_user,
    make_workspace,
    override_database,
)


def _set_access(session, user, workspace, investigation) -> None:
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_workspace_membership] = lambda: make_membership(
        user,
        workspace,
    )
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_db_session] = override_database(session)


def _make_case(investigation) -> AnalysisTestCase:
    now = datetime.now(timezone.utc)
    return AnalysisTestCase(
        id=uuid4(),
        analysis_run_id=uuid4(),
        test_id="T1",
        title="Check dependency health",
        language="http",
        purpose="Check a health endpoint in a test environment.",
        preconditions=["Use a non-production environment."],
        input_data="GET /health",
        expected_result="The endpoint is healthy.",
        test_code=None,
        hypothesis_id="H1",
        evidence_ids=[],
        created_at=now,
        updated_at=now,
    )


def _base_url(workspace_id, investigation_id) -> str:
    return (
        f"/api/v1/workspaces/{workspace_id}/investigations/"
        f"{investigation_id}/test-cases"
    )


def test_list_test_cases_is_investigation_scoped(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    case = _make_case(investigation)
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [case]
    session.scalars = AsyncMock(return_value=results)
    _set_access(session, user, workspace, investigation)

    response = api_client.get(_base_url(workspace.id, investigation.id))

    assert response.status_code == 200
    assert response.json()[0]["id"] == str(case.id)
    statement = session.scalars.await_args.args[0]
    assert "analysis_runs.investigation_id" in str(statement)
    assert investigation.id in statement.compile().params.values()


def test_manual_verification_is_appended_without_running_test_code(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    case = _make_case(investigation)
    session, added = fake_session(scalar_result=case)
    _set_access(session, user, workspace, investigation)

    response = api_client.post(
        f"{_base_url(workspace.id, investigation.id)}/{case.id}/verifications",
        json={
            "status": "blocked",
            "notes": "The staging environment was unavailable.",
            "environment_summary": "Staging, Python 3.12",
        },
    )

    assert response.status_code == 201
    assert response.json()["status"] == "blocked"
    assert added[0].test_case_id == case.id
    assert added[0].verified_by_user_id == user.id
    assert added[0].notes == "The staging environment was unavailable."
    session.commit.assert_awaited_once()


def test_verification_history_is_workspace_and_investigation_scoped(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    case = _make_case(investigation)
    now = datetime.now(timezone.utc)
    verification = VerificationModel(
        id=uuid4(),
        test_case_id=case.id,
        verified_by_user_id=user.id,
        status="passed",
        notes="Observed expected response.",
        environment_summary=None,
        created_at=now,
        updated_at=now,
    )
    session, _ = fake_session(scalar_result=case)
    results = MagicMock()
    results.all.return_value = [verification]
    session.scalars = AsyncMock(return_value=results)
    _set_access(session, user, workspace, investigation)

    response = api_client.get(
        f"{_base_url(workspace.id, investigation.id)}/{case.id}/verifications"
    )

    assert response.status_code == 200
    assert response.json()["items"][0]["status"] == "passed"
    assert response.json()["items"][0]["verified_by_user_id"] == str(user.id)
    statement = session.scalar.await_args.args[0]
    assert investigation.id in statement.compile().params.values()


def test_unknown_test_case_is_hidden_as_not_found(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    session, _ = fake_session()
    _set_access(session, user, workspace, investigation)

    response = api_client.post(
        f"{_base_url(workspace.id, investigation.id)}/{uuid4()}/verifications",
        json={"status": "passed"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Test case not found"


def test_verification_status_is_validated(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    session, _ = fake_session()
    _set_access(session, user, workspace, investigation)

    response = api_client.post(
        f"{_base_url(workspace.id, investigation.id)}/{uuid4()}/verifications",
        json={"status": "executed"},
    )

    assert response.status_code == 422


def test_viewer_cannot_record_manual_verification(api_client: TestClient) -> None:
    owner = make_user("Workspace Owner")
    viewer = make_user("Workspace Viewer")
    workspace = make_workspace(owner)
    investigation = make_investigation(workspace, owner)
    membership = make_membership(viewer, workspace, "viewer")
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: viewer
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        f"{_base_url(workspace.id, investigation.id)}/{uuid4()}/verifications",
        json={"status": "passed"},
    )

    assert response.status_code == 403
    session.scalar.assert_not_awaited()
