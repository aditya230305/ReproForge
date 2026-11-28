from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql

from app.api.deps.workspaces import get_workspace_membership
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


def _set_workspace_access(session, workspace):
    user = make_user()
    membership = make_membership(user, workspace)
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_db_session] = override_database(session)


def test_search_returns_total_and_scopes_all_filters_to_workspace(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user, title="Cache startup failure")
    session, _ = fake_session(scalar_result=1)
    results = MagicMock()
    results.all.return_value = [investigation]
    session.scalars = AsyncMock(return_value=results)
    _set_workspace_access(session, workspace)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/search",
        params={
            "search": "cache 50%_issue",
            "status": "open",
            "severity": "medium",
            "limit": 10,
            "offset": 5,
        },
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["id"] == str(investigation.id)
    assert response.json()["limit"] == 10
    count_statement = session.scalar.await_args.args[0]
    page_statement = session.scalars.await_args.args[0]
    params = page_statement.compile(dialect=postgresql.dialect()).params
    assert workspace.id in params.values()
    assert investigation.status in params.values()
    assert investigation.severity in params.values()
    assert any("50\\%\\_issue" in str(value) for value in params.values())
    assert "investigations.workspace_id" in str(count_statement)


def test_search_rejects_reversed_date_range(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    session, _ = fake_session()
    _set_workspace_access(session, workspace)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/search",
        params={
            "created_after": "2026-02-02T00:00:00Z",
            "created_before": "2026-02-01T00:00:00Z",
        },
    )

    assert response.status_code == 422
    session.scalar.assert_not_awaited()


def test_workspace_analytics_aggregates_all_status_and_severity_rows(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    session, _ = fake_session(scalar_result=3)

    def result(rows):
        response = MagicMock()
        response.all.return_value = rows
        return response

    session.execute = AsyncMock(
        side_effect=[
            result([("open", 2), ("resolved", 1)]),
            result([("critical", 1), ("low", 2)]),
            result([("parse", 1), (None, 2)]),
        ]
    )
    _set_workspace_access(session, workspace)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/analytics/summary"
    )

    assert response.status_code == 200
    assert response.json()["total_investigations"] == 3
    assert response.json()["active_investigations"] == 2
    assert response.json()["resolved_investigations"] == 1
    assert response.json()["critical_investigations"] == 1
    assert response.json()["by_status"]["investigating"] == 0
    assert response.json()["by_severity"]["critical"] == 1
    assert response.json()["by_error_category"] == {
        "parse": 1,
        "Unspecified": 2,
    }
    assert session.execute.await_count == 3
