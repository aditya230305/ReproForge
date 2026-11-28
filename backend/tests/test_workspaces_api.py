from datetime import datetime, timezone
from uuid import uuid4
from unittest.mock import AsyncMock, MagicMock

from sqlalchemy.dialects import postgresql

from app.api.deps.auth import get_current_user
from app.api.deps.workspaces import get_workspace_membership
from app.db.models import User, Workspace, WorkspaceMembership
from app.db.session import get_db_session
from app.main import app
from tests.helpers import fake_session, override_database


def make_user(name: str = "Ada Lovelace") -> User:
    now = datetime.now(timezone.utc)
    return User(
        id=uuid4(),
        email=f"{name.split()[0].lower()}@example.com",
        hashed_password="not-used",
        full_name=name,
        is_active=True,
        created_at=now,
        updated_at=now,
    )


def make_workspace(owner: User, name: str = "Engineering") -> Workspace:
    now = datetime.now(timezone.utc)
    return Workspace(
        id=uuid4(),
        name=name,
        owner_id=owner.id,
        created_at=now,
        updated_at=now,
    )


def test_workspace_creation_assigns_owner_membership(api_client) -> None:
    owner = make_user()
    session, added = fake_session()
    app.dependency_overrides[get_current_user] = lambda: owner
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        "/api/v1/workspaces",
        json={"name": "  Compiler team  "},
    )

    assert response.status_code == 201
    workspace, membership = added
    assert response.json()["name"] == "Compiler team"
    assert workspace.owner_id == owner.id
    assert membership.user_id == owner.id
    assert membership.workspace_id == workspace.id
    assert membership.role == "owner"
    session.commit.assert_awaited_once()


def test_workspace_list_is_filtered_by_authenticated_membership(api_client) -> None:
    user = make_user()
    workspace = make_workspace(user)
    session, _ = fake_session()
    results = MagicMock()
    results.all.return_value = [workspace]
    session.scalars = AsyncMock(return_value=results)
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get("/api/v1/workspaces")
    statement = session.scalars.await_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())

    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [str(workspace.id)]
    assert "workspace_memberships.user_id" in str(compiled)
    assert user.id in compiled.params.values()


def test_non_member_cannot_get_workspace(api_client) -> None:
    user = make_user()
    session, _ = fake_session()
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.get(f"/api/v1/workspaces/{uuid4()}")

    assert response.status_code == 404
    assert response.json()["detail"] == "Workspace not found"


def test_owner_can_get_workspace_and_member_list(api_client) -> None:
    owner = make_user()
    workspace = make_workspace(owner)
    member = make_user("Grace Hopper")
    membership = WorkspaceMembership(
        id=uuid4(),
        user_id=member.id,
        workspace_id=workspace.id,
        role="member",
        created_at=datetime.now(timezone.utc),
        user=member,
        workspace=workspace,
    )
    session, _ = fake_session(membership)
    results = MagicMock()
    results.all.return_value = [membership]
    session.scalars = AsyncMock(return_value=results)
    app.dependency_overrides[get_current_user] = lambda: owner
    app.dependency_overrides[get_db_session] = override_database(session)

    workspace_response = api_client.get(f"/api/v1/workspaces/{workspace.id}")
    members_response = api_client.get(
        f"/api/v1/workspaces/{workspace.id}/members"
    )

    assert workspace_response.status_code == 200
    assert workspace_response.json()["owner_id"] == str(owner.id)
    assert members_response.status_code == 200
    assert members_response.json()[0]["email"] == member.email
    assert members_response.json()[0]["role"] == "member"
    assert "hashed_password" not in members_response.json()[0]


def test_only_owner_or_admin_can_update_workspace(api_client) -> None:
    non_owner = make_user("Grace Hopper")
    owner = make_user()
    workspace = make_workspace(owner)
    membership = WorkspaceMembership(
        id=uuid4(),
        user_id=non_owner.id,
        workspace_id=workspace.id,
        role="viewer",
        created_at=datetime.now(timezone.utc),
        workspace=workspace,
        user=non_owner,
    )
    session, _ = fake_session(membership)
    app.dependency_overrides[get_current_user] = lambda: non_owner
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}",
        json={"name": "Not authorized"},
    )

    assert response.status_code == 403
    session.commit.assert_not_awaited()


def test_workspace_admin_can_update_but_invalid_owner_role_cannot(api_client) -> None:
    admin = make_user("Grace Hopper")
    owner = make_user()
    workspace = make_workspace(owner)
    admin_membership = WorkspaceMembership(
        id=uuid4(),
        user_id=admin.id,
        workspace_id=workspace.id,
        role="admin",
        created_at=datetime.now(timezone.utc),
        workspace=workspace,
        user=admin,
    )
    session, _ = fake_session(admin_membership)
    app.dependency_overrides[get_current_user] = lambda: admin
    app.dependency_overrides[get_db_session] = override_database(session)

    updated = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}",
        json={"name": "Updated by admin"},
    )

    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated by admin"
    session.commit.assert_awaited_once()

    other_user = make_user("Linus Torvalds")
    invalid_owner_membership = WorkspaceMembership(
        id=uuid4(),
        user_id=other_user.id,
        workspace_id=workspace.id,
        role="owner",
        created_at=datetime.now(timezone.utc),
        workspace=workspace,
        user=other_user,
    )
    app.dependency_overrides[get_current_user] = lambda: other_user
    app.dependency_overrides[get_workspace_membership] = lambda: invalid_owner_membership

    invalid_owner = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}",
        json={"name": "Invalid owner"},
    )

    assert invalid_owner.status_code == 403


def test_workspace_owner_can_update_name(api_client) -> None:
    owner = make_user()
    workspace = make_workspace(owner)
    owner_membership = WorkspaceMembership(
        id=uuid4(),
        user_id=owner.id,
        workspace_id=workspace.id,
        role="owner",
        created_at=datetime.now(timezone.utc),
        workspace=workspace,
        user=owner,
    )
    session, _ = fake_session(owner_membership)
    app.dependency_overrides[get_current_user] = lambda: owner
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.patch(
        f"/api/v1/workspaces/{workspace.id}",
        json={"name": "Owner update"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Owner update"
