from collections.abc import AsyncIterator, Callable
from types import SimpleNamespace
from uuid import UUID

from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.exc import OperationalError

from app.db.session import get_db_session
from app.main import app


class SuccessfulSession:
    async def execute(self, statement: object) -> SimpleNamespace:
        assert str(statement) == "SELECT 1"
        return SimpleNamespace()


class UnavailableSession:
    async def execute(self, statement: object) -> None:
        raise OperationalError(str(statement), {}, RuntimeError("database offline"))


def session_override(
    session: SuccessfulSession | UnavailableSession,
) -> Callable[[], AsyncIterator[SuccessfulSession | UnavailableSession]]:
    async def override() -> AsyncIterator[SuccessfulSession | UnavailableSession]:
        yield session

    return override


def test_health_endpoint_is_liveness_only() -> None:
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "alive"
    UUID(response.headers["x-request-id"])


def test_readiness_executes_database_probe() -> None:
    app.dependency_overrides[get_db_session] = session_override(SuccessfulSession())
    try:
        with TestClient(app) as client:
            response = client.get("/ready")
    finally:
        app.dependency_overrides.pop(get_db_session, None)

    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "connected"}


def test_readiness_reports_database_failure_without_details() -> None:
    app.dependency_overrides[get_db_session] = session_override(UnavailableSession())
    try:
        with TestClient(app) as client:
            response = client.get("/api/v1/ready")
    finally:
        app.dependency_overrides.pop(get_db_session, None)

    assert response.status_code == 503
    assert response.json()["detail"] == {
        "status": "not_ready",
        "database": "unavailable",
    }


def test_ai_health_reports_configuration_without_exposing_secrets(
    monkeypatch,
) -> None:
    from app.core.config import settings

    monkeypatch.setattr(settings, "GEMINI_API_KEY", SecretStr("test-secret"))
    monkeypatch.setattr(
        "app.api.routes.health.is_embedding_model_loaded",
        lambda: True,
    )

    with TestClient(app) as client:
        response = client.get("/api/v1/health/ai")

    assert response.status_code == 200
    assert response.json() == {
        "gemini_configured": True,
        "embedding_model_loaded": True,
    }
    assert "test-secret" not in response.text
