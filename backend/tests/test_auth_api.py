from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import uuid4

from jose import jwt
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.db.models import User, Workspace, WorkspaceMembership
from app.db.session import get_db_session
from app.main import app
from app.services.security import verify_password
from tests.helpers import fake_session, override_database


def make_user(
    *,
    email: str = "ada@example.com",
    password_hash: str = "unused",
    active: bool = True,
) -> User:
    now = datetime.now(timezone.utc)
    return User(
        id=uuid4(),
        email=email,
        hashed_password=password_hash,
        full_name="Ada Lovelace",
        is_active=active,
        created_at=now,
        updated_at=now,
    )


def test_registration_creates_user_and_personal_workspace(api_client) -> None:
    session, added = fake_session()
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "  Ada Lovelace ",
            "email": "ADA@Example.com",
            "password": "correct horse battery staple",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "ada@example.com"
    assert body["full_name"] == "Ada Lovelace"
    assert "hashed_password" not in body
    assert [type(obj) for obj in added] == [
        User,
        Workspace,
        WorkspaceMembership,
    ]
    user, workspace, membership = added
    assert user.hashed_password != "correct horse battery staple"
    assert verify_password("correct horse battery staple", user.hashed_password)
    assert workspace.name == "Personal workspace"
    assert workspace.owner_id == user.id
    assert membership.user_id == user.id
    assert membership.workspace_id == workspace.id
    assert membership.role == "owner"
    session.commit.assert_awaited_once()


def test_duplicate_registration_returns_conflict(api_client) -> None:
    session, added = fake_session(uuid4())
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada",
            "email": "ada@example.com",
            "password": "correct horse battery staple",
        },
    )

    assert response.status_code == 409
    assert not added
    session.rollback.assert_awaited_once()


def test_concurrent_duplicate_registration_is_conflict(api_client) -> None:
    session, _ = fake_session()
    session.flush.side_effect = IntegrityError(
        "INSERT INTO users",
        {},
        SimpleNamespace(constraint_name="uq_users_email"),
    )
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada",
            "email": "ada@example.com",
            "password": "correct horse battery staple",
        },
    )

    assert response.status_code == 409
    session.rollback.assert_awaited_once()


def test_registration_rejects_invalid_email_and_weak_password(api_client) -> None:
    invalid_email = api_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada",
            "email": "not-an-email",
            "password": "correct horse battery staple",
        },
    )
    weak_password = api_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada",
            "email": "ada@example.com",
            "password": "short",
        },
    )

    assert invalid_email.status_code == 422
    assert weak_password.status_code == 422
    assert "input" not in weak_password.json()["detail"][0]


def test_login_returns_signed_access_token(api_client) -> None:
    from app.services.security import hash_password

    user = make_user(password_hash=hash_password("correct horse battery staple"))
    session, _ = fake_session(user)
    app.dependency_overrides[get_db_session] = override_database(session)

    response = api_client.post(
        "/api/v1/auth/login",
        json={
            "email": "ADA@example.com",
            "password": "correct horse battery staple",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    claims = jwt.decode(
        body["access_token"],
        settings.JWT_SECRET_KEY.get_secret_value(),
        algorithms=[settings.JWT_ALGORITHM],
    )
    assert claims["sub"] == str(user.id)
    assert claims["exp"] > claims["iat"]


def test_login_uses_same_error_for_unknown_user_and_wrong_password(api_client) -> None:
    user = make_user()
    session, _ = fake_session(user)
    app.dependency_overrides[get_db_session] = override_database(session)
    wrong_password = api_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "incorrect password"},
    )

    missing_session, _ = fake_session()
    app.dependency_overrides[get_db_session] = override_database(missing_session)
    unknown_user = api_client.post(
        "/api/v1/auth/login",
        json={"email": "missing@example.com", "password": "incorrect password"},
    )

    assert wrong_password.status_code == unknown_user.status_code == 401
    assert wrong_password.json() == unknown_user.json()


def test_expired_and_invalid_tokens_are_rejected(api_client) -> None:
    user_id = uuid4()
    now = datetime.now(timezone.utc)
    expired_token = jwt.encode(
        {
            "sub": str(user_id),
            "iat": now - timedelta(minutes=10),
            "exp": now - timedelta(minutes=1),
        },
        settings.JWT_SECRET_KEY.get_secret_value(),
        algorithm=settings.JWT_ALGORITHM,
    )
    session, _ = fake_session()
    app.dependency_overrides[get_db_session] = override_database(session)

    expired_response = api_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    invalid_response = api_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )

    assert expired_response.status_code == invalid_response.status_code == 401
    assert expired_response.json() == invalid_response.json()
    session.scalar.assert_not_awaited()


def test_current_user_returns_safe_profile_and_logout_is_explicit(api_client) -> None:
    user = make_user()
    session, _ = fake_session(user)
    app.dependency_overrides[get_db_session] = override_database(session)
    token = jwt.encode(
        {
            "sub": str(user.id),
            "iat": datetime.now(timezone.utc),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        },
        settings.JWT_SECRET_KEY.get_secret_value(),
        algorithm=settings.JWT_ALGORITHM,
    )
    headers = {"Authorization": f"Bearer {token}"}

    current = api_client.get("/api/v1/auth/me", headers=headers)
    logout = api_client.post("/api/v1/auth/logout", headers=headers)

    assert current.status_code == 200
    assert current.json()["email"] == user.email
    assert "hashed_password" not in current.json()
    assert logout.status_code == 200
    assert "remains valid until" in logout.json()["message"]


def test_missing_or_inactive_authentication_is_rejected(api_client) -> None:
    missing = api_client.get("/api/v1/auth/me")
    inactive_user = make_user(active=False)
    session, _ = fake_session()
    app.dependency_overrides[get_db_session] = override_database(session)
    token = jwt.encode(
        {
            "sub": str(inactive_user.id),
            "iat": datetime.now(timezone.utc),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        },
        settings.JWT_SECRET_KEY.get_secret_value(),
        algorithm=settings.JWT_ALGORITHM,
    )
    inactive = api_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert missing.status_code == inactive.status_code == 401
    query = session.scalar.await_args.args[0]
    assert "users.is_active IS true" in str(query)
