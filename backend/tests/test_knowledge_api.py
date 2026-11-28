from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient

from app.api.deps.auth import get_current_user
from app.api.deps.workspaces import (
    get_workspace_membership,
    require_workspace_contributor,
    require_workspace_editor,
)
from app.db.models import KnowledgeDocument
from app.db.session import get_db_session
from app.main import app
from tests.helpers import (
    fake_session,
    make_membership,
    make_user,
    make_workspace,
    override_database,
)


def _set_workspace_access(session, user, membership) -> None:
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[require_workspace_contributor] = lambda: membership
    app.dependency_overrides[require_workspace_editor] = lambda: membership
    app.dependency_overrides[get_db_session] = override_database(session)


def _make_document(workspace_id) -> KnowledgeDocument:
    now = datetime.now(timezone.utc)
    return KnowledgeDocument(
        id=uuid4(),
        workspace_id=workspace_id,
        original_filename="runbook.md",
        content_type="text/markdown",
        file_size=240,
        content_hash="a" * 64,
        extracted_characters=200,
        chunk_count=2,
        status="ready",
        failure_code=None,
        created_at=now,
        updated_at=now,
    )


def test_list_workspace_documents_is_scoped(api_client: TestClient) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace, "viewer")
    document = _make_document(workspace.id)
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [document]
    session.scalars = AsyncMock(return_value=results)
    _set_workspace_access(session, user, membership)

    response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/knowledge/documents",
        params={"limit": 10, "offset": 3},
    )

    assert response.status_code == 200
    assert response.json()["items"][0]["id"] == str(document.id)
    statement = session.scalars.await_args.args[0]
    assert workspace.id in statement.compile().params.values()


def test_upload_rejects_file_over_limit_before_ingestion(
    api_client: TestClient,
    monkeypatch,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace)
    session, _ = fake_session()
    _set_workspace_access(session, user, membership)
    monkeypatch.setattr(
        "app.api.routes.knowledge.settings.MAX_KNOWLEDGE_FILE_BYTES",
        4,
    )

    response = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/knowledge/documents",
        files={"file": ("sample.txt", b"12345", "text/plain")},
    )

    assert response.status_code == 413
    assert "size limit" in response.json()["detail"]


def test_delete_document_returns_empty_204(
    api_client: TestClient,
    monkeypatch,
) -> None:
    user = make_user()
    workspace = make_workspace(user)
    membership = make_membership(user, workspace, "admin")
    document = _make_document(workspace.id)
    session, _ = fake_session(scalar_result=document)
    _set_workspace_access(session, user, membership)
    delete_document = AsyncMock()
    monkeypatch.setattr(
        "app.api.routes.knowledge.document_service.get_document",
        AsyncMock(return_value=document),
    )
    monkeypatch.setattr(
        "app.api.routes.knowledge.document_service.delete_document",
        delete_document,
    )

    response = api_client.delete(
        f"/api/v1/workspaces/{workspace.id}/knowledge/documents/{document.id}"
    )

    assert response.status_code == 204
    assert response.content == b""
    delete_document.assert_awaited_once()


def test_viewer_cannot_upload_workspace_document(api_client: TestClient) -> None:
    owner = make_user("Workspace Owner")
    viewer = make_user("Workspace Viewer")
    workspace = make_workspace(owner)
    membership = make_membership(viewer, workspace, "viewer")
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: viewer
    app.dependency_overrides[get_workspace_membership] = lambda: membership
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        f"/api/v1/workspaces/{workspace.id}/knowledge/documents",
        files={"file": ("sample.txt", b"text", "text/plain")},
    )

    assert response.status_code == 403
