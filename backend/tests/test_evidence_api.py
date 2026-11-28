from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql
from sqlalchemy.exc import IntegrityError

from app.api.deps.auth import get_current_user
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import (
    get_workspace_membership,
    require_workspace_contributor,
)
from app.db.models import Investigation, WorkspaceMembership
from app.db.session import get_db_session
from app.main import app
from tests.helpers import (
    fake_session,
    make_evidence,
    make_investigation,
    make_membership,
    make_user,
    make_workspace,
    override_database,
)


def _set_parent_access(
    session,
    investigation: Investigation,
    membership: WorkspaceMembership | None = None,
) -> None:
    app.dependency_overrides[get_workspace_investigation] = lambda: investigation
    app.dependency_overrides[get_db_session] = override_database(session)
    if membership is not None:
        app.dependency_overrides[get_workspace_membership] = lambda: membership
        app.dependency_overrides[get_current_user] = lambda: membership.user


def test_create_text_evidence_records_supported_fields(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace, "member")
    session, added = fake_session()
    _set_parent_access(session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership

    response = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence",
        json={
            "evidence_type": "stack_trace",
            "title": "Startup failure",
            "content": "  Traceback:\n  RuntimeError\n",
            "source": "worker process",
            "metadata": {"runtime": "python", "attempt": 2},
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["investigation_id"] == str(investigation.id)
    assert body["evidence_type"] == "stack_trace"
    assert body["content"] == "  Traceback:\n  RuntimeError\n"
    assert body["metadata"] == {"runtime": "python", "attempt": 2}
    evidence = added[0]
    assert evidence.investigation_id == investigation.id
    assert evidence.evidence_metadata == {"runtime": "python", "attempt": 2}
    session.commit.assert_awaited_once()


def test_evidence_content_and_metadata_are_optional(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace, "member")
    session, added = fake_session()
    _set_parent_access(session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership

    response = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence",
        json={"evidence_type": "other"},
    )

    assert response.status_code == 201
    assert response.json()["content"] is None
    assert response.json()["metadata"] == {}
    assert added[0].content is None


def test_evidence_validates_type_content_metadata_and_body_fields(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace, "member")
    session, _ = fake_session()
    _set_parent_access(session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership
    workspace_id, investigation_id = workspace.id, investigation.id
    base_url = (
        f"/api/v1/workspaces/{workspace_id}/investigations/{investigation_id}/evidence"
    )
    invalid_type = api_client.post(base_url, json={"evidence_type": "binary"})
    excessive_content = api_client.post(
        base_url,
        json={
            "evidence_type": "log",
            "content": "x" * 1_000_001,
        },
    )
    excessive_utf8_content = api_client.post(
        base_url,
        json={
            "evidence_type": "log",
            "content": "é" * 500_001,
        },
    )
    excessive_metadata = api_client.post(
        base_url,
        json={
            "evidence_type": "log",
            "metadata": {"large": "x" * 65_537},
        },
    )
    invalid_unicode = api_client.post(
        base_url,
        content='{"evidence_type":"log","content":"\\ud800"}',
        headers={"content-type": "application/json"},
    )
    reassigned_investigation = api_client.post(
        base_url,
        json={
            "evidence_type": "log",
            "investigation_id": str(uuid4()),
        },
    )

    assert all(
        response.status_code == 422
        for response in (
            invalid_type,
            excessive_content,
            excessive_utf8_content,
            excessive_metadata,
            invalid_unicode,
            reassigned_investigation,
        )
    )
    assert "input" not in excessive_content.json()["detail"][0]


def test_list_evidence_is_investigation_scoped_and_paginated(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation, title="Older evidence")
    newer_evidence = make_evidence(investigation, title="Newer evidence")
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [newer_evidence, evidence]
    session.scalars = AsyncMock(return_value=results)
    _set_parent_access(session, investigation)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence",
        params={"limit": 4, "offset": 8},
    )

    statement = session.scalars.await_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())
    sql = str(compiled)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        str(newer_evidence.id),
        str(evidence.id),
    ]
    assert "evidence.investigation_id" in sql
    assert "ORDER BY evidence.created_at DESC, evidence.id DESC" in sql
    assert {investigation.id, 4, 8} <= set(compiled.params.values())


def test_evidence_pagination_bounds_are_validated(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    membership = make_membership(user, workspace, "viewer")
    session, _ = fake_session()
    _set_parent_access(session, investigation, membership)
    path = f"/api/v1/workspaces/{workspace.id}/investigations/{investigation.id}/evidence"
    assert api_client.get(path, params={"limit": 0}).status_code == 422
    assert api_client.get(path, params={"offset": -1}).status_code == 422


def test_get_evidence_returns_record_for_parent_investigation(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(evidence.id)
    assert response.json()["metadata"] == {}


def test_evidence_id_from_another_investigation_is_not_found(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation_a = make_investigation(workspace, user, title="A")
    investigation_b = make_investigation(workspace, user, title="B")
    evidence_a = make_evidence(investigation_a)
    session, _ = fake_session()
    _set_parent_access(session, investigation_b)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation_b.id}/evidence/{evidence_a.id}",
    )

    query = session.scalar.await_args.args[0]
    compiled = query.compile(dialect=postgresql.dialect())
    assert response.status_code == 404
    assert response.json()["detail"] == "Evidence not found"
    assert "evidence.investigation_id" in str(compiled)
    assert investigation_b.id in compiled.params.values()


def test_update_evidence_is_partial_and_protected_fields_are_rejected(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(
        investigation,
        title="Original",
        content="line 1\nline 2",
    )
    membership = make_membership(user, workspace, "member")
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership

    response = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
        json={"source": "updated source"},
    )
    protected = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
        json={
            "id": str(uuid4()),
            "workspace_id": str(uuid4()),
            "investigation_id": str(uuid4()),
            "created_at": "2026-01-01T00:00:00Z",
            "updated_at": "2026-01-01T00:00:00Z",
            "title": "Forbidden",
        },
    )
    empty_patch = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
        json={},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Original"
    assert response.json()["content"] == "line 1\nline 2"
    assert response.json()["source"] == "updated source"
    assert protected.status_code == empty_patch.status_code == 422
    assert session.commit.await_count == 1


def test_evidence_patch_can_clear_content_and_metadata_cannot_be_null(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    membership = make_membership(user, workspace, "member")
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership

    clear_content = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
        json={"content": None, "metadata": {}},
    )
    null_metadata = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
        json={"metadata": None},
    )

    assert clear_content.status_code == 200
    assert clear_content.json()["content"] is None
    assert clear_content.json()["metadata"] == {}
    assert null_metadata.status_code == 422


def test_viewer_cannot_create_update_or_delete_evidence(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    viewer_membership = make_membership(user, workspace, "viewer")
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation, viewer_membership)
    app.dependency_overrides[get_current_user] = lambda: user

    base = (
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence"
    )
    create = api_client.post(base, json={"evidence_type": "log"})
    update = api_client.patch(f"{base}/{evidence.id}", json={"title": "No"})
    delete = api_client.delete(f"{base}/{evidence.id}")

    assert create.status_code == update.status_code == delete.status_code == 403
    session.commit.assert_not_awaited()
    session.delete.assert_not_awaited()


def test_owner_can_delete_evidence_and_integrity_errors_are_safe(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    membership = make_membership(user, workspace)
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation, membership)

    response = api_client.delete(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
    )
    assert response.status_code == 204
    session.delete.assert_awaited_once_with(evidence)
    session.commit.assert_awaited_once()

    failed_session, _ = fake_session()
    failed_session.flush.side_effect = IntegrityError(
        "INSERT INTO evidence",
        {},
        RuntimeError("sensitive database detail"),
    )
    _set_parent_access(failed_session, investigation, membership)
    app.dependency_overrides[require_workspace_contributor] = lambda: membership
    conflict = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence",
        json={"evidence_type": "log"},
    )
    assert conflict.status_code == 409
    assert "sensitive database detail" not in conflict.text
    failed_session.rollback.assert_awaited_once()


def test_unauthorized_workspace_and_cross_workspace_investigation_are_hidden(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence",
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Workspace not found"
    session.scalars.assert_not_awaited()


def test_unauthorized_user_cannot_retrieve_evidence_by_id(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Workspace not found"
    session.scalar.assert_awaited_once()


def test_evidence_creation_cannot_target_another_workspace_investigation(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace_a = make_workspace(user, "A")
    workspace_b = make_workspace(user, "B")
    investigation_a = make_investigation(workspace_a, user)
    membership_b = make_membership(user, workspace_b)
    session, added = fake_session()
    session.scalar.side_effect = [membership_b, None]
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        f"/api/v1/workspaces/{workspace_b.id}/investigations/"
        f"{investigation_a.id}/evidence",
        json={"evidence_type": "log", "content": "injected"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Investigation not found"
    assert not added
    session.commit.assert_not_awaited()


def test_evidence_from_a_private_workspace_cannot_be_accessed_or_changed(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace_a = make_workspace(user, "A")
    workspace_b = make_workspace(user, "B")
    investigation_a = make_investigation(workspace_a, user)
    evidence_a = make_evidence(investigation_a)
    membership_b = make_membership(user, workspace_b)

    for method in ("get", "patch", "delete"):
        session, _ = fake_session()
        session.scalar.side_effect = [membership_b, None]
        app.dependency_overrides[get_current_user] = lambda: user
        app.dependency_overrides[get_db_session] = override_database(session)
        url = (
            f"/api/v1/workspaces/{workspace_b.id}/investigations/"
            f"{investigation_a.id}/evidence/{evidence_a.id}"
        )
        if method == "get":
            response = api_client.get(url)
        elif method == "patch":
            response = api_client.patch(url, json={"title": "not allowed"})
        else:
            response = api_client.delete(url)

        assert response.status_code == 404
        assert response.json()["detail"] == "Investigation not found"
        assert session.scalar.await_count == 2
        session.commit.assert_not_awaited()
        session.delete.assert_not_awaited()


def test_evidence_from_another_investigation_cannot_be_updated_or_deleted(
    api_client: TestClient,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation_a = make_investigation(workspace, user, title="A")
    investigation_b = make_investigation(workspace, user, title="B")
    evidence_a = make_evidence(investigation_a)
    membership = make_membership(user, workspace)

    for method in ("patch", "delete"):
        session, _ = fake_session()
        _set_parent_access(session, investigation_b, membership)
        if method == "patch":
            response = api_client.patch(
                f"/api/v1/workspaces/{workspace.id}/investigations/"
                f"{investigation_b.id}/evidence/{evidence_a.id}",
                json={"title": "not allowed"},
            )
        else:
            response = api_client.delete(
                f"/api/v1/workspaces/{workspace.id}/investigations/"
                f"{investigation_b.id}/evidence/{evidence_a.id}",
            )
        assert response.status_code == 404
        session.commit.assert_not_awaited()
        session.delete.assert_not_awaited()


def test_read_only_member_can_read_evidence(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    investigation = make_investigation(workspace, user)
    evidence = make_evidence(investigation)
    membership = make_membership(user, workspace, "viewer")
    session, _ = fake_session(evidence)
    _set_parent_access(session, investigation, membership)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/investigations/"
        f"{investigation.id}/evidence/{evidence.id}",
    )
    assert response.status_code == 200
