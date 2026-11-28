from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql
from sqlalchemy.exc import IntegrityError

from app.api.deps.auth import get_current_user
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import get_workspace_membership
from app.db.models import Investigation, WorkspaceMembership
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


def _set_workspace_access(
    session,
    user,
    membership: WorkspaceMembership,
) -> None:
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_db_session] = override_database(session)


def _set_investigation_access(
    session,
    investigation: Investigation,
    membership: WorkspaceMembership,
) -> None:
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_current_user] = lambda: membership.user
    app.dependency_overrides[get_db_session] = override_database(session)


def test_create_investigation_sets_workspace_creator_and_initial_status(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    session, added = fake_session()
    _set_workspace_access(session, user, membership)

    response = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        json={
            "title": "  Compiler crash  ",
            "description": "Reproduces on startup",
            "severity": "high",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Compiler crash"
    assert body["workspace_id"] == str(workspace.id)
    assert body["created_by_user_id"] == str(user.id)
    assert body["status"] == "open"
    assert body["severity"] == "high"
    assert len(added) == 1
    session.commit.assert_awaited_once()


def test_create_rejects_missing_title_invalid_values_and_protected_fields(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    session, _ = fake_session()
    _set_workspace_access(session, user, membership)
    workspace_id = workspace.id
    missing_title = api_client.post(
        f"/api/v1/workspaces/{workspace_id}/investigations",
        json={"description": "No title"},
    )
    blank_title = api_client.post(
        f"/api/v1/workspaces/{workspace_id}/investigations",
        json={"title": "   "},
    )
    invalid_severity = api_client.post(
        f"/api/v1/workspaces/{workspace_id}/investigations",
        json={"title": "Crash", "severity": "urgent"},
    )
    caller_selected_status = api_client.post(
        f"/api/v1/workspaces/{workspace_id}/investigations",
        json={"title": "Crash", "status": "resolved"},
    )
    caller_selected_workspace = api_client.post(
        f"/api/v1/workspaces/{workspace_id}/investigations",
        json={
            "title": "Crash",
            "id": str(uuid4()),
            "workspace_id": str(uuid4()),
            "created_by_user_id": str(uuid4()),
            "created_at": "2026-01-01T00:00:00Z",
            "updated_at": "2026-01-01T00:00:00Z",
        },
    )

    assert all(
        result.status_code == 422
        for result in (
            missing_title,
            blank_title,
            invalid_severity,
            caller_selected_status,
            caller_selected_workspace,
        )
    )
    assert "input" not in caller_selected_workspace.json()["detail"][0]


def test_list_investigations_filters_paginates_and_orders_deterministically(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    investigation = make_investigation(workspace, user, severity="critical")
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [investigation]
    session.scalars = AsyncMock(return_value=results)
    _set_workspace_access(session, user, membership)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        params={
            "limit": 7,
            "offset": 14,
            "status": "open",
            "severity": "critical",
        },
    )

    statement = session.scalars.await_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())
    sql = str(compiled)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [str(investigation.id)]
    assert "investigations.workspace_id" in sql
    assert "investigations.status" in sql
    assert "investigations.severity" in sql
    assert "ORDER BY investigations.created_at DESC, investigations.id DESC" in sql
    assert {workspace.id, 7, 14, "open", "critical"} <= set(compiled.params.values())


def test_list_pagination_bounds_are_validated(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    session, _ = fake_session()
    app.dependency_overrides[get_workspace_membership] = lambda: make_membership(
        user,
        workspace,
    )
    app.dependency_overrides[get_db_session] = override_database(session)
    too_many = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        params={"limit": 101},
    )
    negative_offset = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        params={"offset": -1},
    )
    assert too_many.status_code == negative_offset.status_code == 422


def test_list_requires_workspace_membership(api_client: TestClient) -> None:
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: make_user()
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"/api/v1/workspaces/{uuid4()}/investigations",
    )

    assert response.status_code == 404
    session.scalars.assert_not_awaited()


def test_get_investigation_returns_safe_workspace_scoped_record(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace)
    session, _ = fake_session()
    _set_investigation_access(session, investigation, membership)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
    )

    assert response.status_code == 200
    assert response.json()["workspace_id"] == str(workspace.id)
    assert response.json()["created_by_user_id"] == str(user.id)


def test_investigation_id_from_another_workspace_is_not_found(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace_a = make_workspace(user, "A")
    workspace_b = make_workspace(user, "B")
    investigation_a = make_investigation(workspace_a, user)
    membership_b = make_membership(user, workspace_b)
    session, _ = fake_session()
    session.scalar.side_effect = [membership_b, None]
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace_b.id}/investigations/{investigation_a.id}",
    )

    query = session.scalar.await_args_list[-1].args[0]
    compiled = query.compile(dialect=postgresql.dialect())
    assert response.status_code == 404
    assert response.json()["detail"] == "Investigation not found"
    assert "investigations.workspace_id" in str(compiled)
    assert workspace_b.id in compiled.params.values()


def test_update_supports_partial_fields_and_rejects_protected_fields(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(
        workspace,
        user,
        title="Original title",
        description="Original description",
    )
    membership = make_membership(user, workspace)
    session, _ = fake_session(investigation)
    _set_investigation_access(session, investigation, membership)

    response = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
        json={"description": None, "status": "investigating"},
    )
    protected = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
        json={"workspace_id": str(uuid4()), "title": "Changed"},
    )
    empty_patch = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
        json={},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Original title"
    assert response.json()["description"] is None
    assert response.json()["status"] == "investigating"
    assert protected.status_code == empty_patch.status_code == 422
    assert session.commit.await_count == 1


def test_update_rejects_invalid_status_and_severity(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace)
    session, _ = fake_session(investigation)
    _set_investigation_access(session, investigation, membership)
    workspace_id, investigation_id = workspace.id, investigation.id
    invalid_status = api_client.patch(
        f"/api/v1/workspaces/{workspace_id}/investigations/{investigation_id}",
        json={"status": "reopened"},
    )
    invalid_severity = api_client.patch(
        f"/api/v1/workspaces/{workspace_id}/investigations/{investigation_id}",
        json={"severity": "blocker"},
    )
    assert invalid_status.status_code == invalid_severity.status_code == 422


def test_viewer_cannot_create_or_delete_investigations(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    viewer_membership = make_membership(user, workspace, "viewer")
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_workspace_membership] = lambda: viewer_membership
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_db_session] = override_database(session)

    create = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        json={"title": "Viewer cannot create"},
    )
    delete = api_client.delete(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
    )

    assert create.status_code == delete.status_code == 403
    session.commit.assert_not_awaited()
    session.delete.assert_not_awaited()


def test_owner_can_delete_investigation_and_database_errors_are_safe(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace)
    session, _ = fake_session(investigation)
    _set_investigation_access(session, investigation, membership)

    response = api_client.delete(
        f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}",
    )
    assert response.status_code == 204
    session.delete.assert_awaited_once_with(investigation)
    session.commit.assert_awaited_once()

    failed_session, _ = fake_session()
    failed_session.flush.side_effect = IntegrityError(
        "INSERT INTO investigations",
        {},
        RuntimeError("sensitive database detail"),
    )
    _set_workspace_access(failed_session, user, membership)
    conflict = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations",
        json={"title": "Conflict"},
    )
    assert conflict.status_code == 409
    assert "sensitive database detail" not in conflict.text
    failed_session.rollback.assert_awaited_once()


def test_workspace_b_investigation_ids_cannot_be_updated_or_deleted(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace_a = make_workspace(user, "A")
    workspace_b = make_workspace(user, "B")
    investigation_a = make_investigation(workspace_a, user)
    membership_b = make_membership(user, workspace_b)

    for method in ("patch", "delete"):
        session, _ = fake_session()
        session.scalar.side_effect = [membership_b, None]
        app.dependency_overrides[get_current_user] = lambda: user
        app.dependency_overrides[get_db_session] = override_database(session)
        url = (
            f"/api/v1/workspaces/{workspace_b.id}/investigations/"
            f"{investigation_a.id}"
        )
        response = (
            api_client.patch(url, json={"title": "Unauthorized"})
            if method == "patch"
            else api_client.delete(url)
        )
        assert response.status_code == 404
        session.commit.assert_not_awaited()
        session.delete.assert_not_awaited()
