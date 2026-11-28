import pytest
from pydantic import SecretStr, ValidationError
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings


def test_database_urls_are_derived_with_encoded_credentials() -> None:
    config = Settings(
        _env_file=None,
        POSTGRES_USER="repro user",
        POSTGRES_PASSWORD="p@ss:/word",
        POSTGRES_DB="reproforge",
        POSTGRES_HOST="db.local",
        POSTGRES_PORT=5544,
    )

    async_url = make_url(config.database_url)
    sync_url = make_url(config.sync_database_url)

    assert async_url.drivername == "postgresql+asyncpg"
    assert async_url.username == "repro user"
    assert async_url.password == "p@ss:/word"
    assert async_url.host == "db.local"
    assert async_url.port == 5544
    assert sync_url.drivername == "postgresql+psycopg2"
    assert sync_url.password == "p@ss:/word"


def test_environment_variables_are_loaded(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "test")
    monkeypatch.setenv("PORT", "8123")
    monkeypatch.setenv("BACKEND_CORS_ORIGINS", '["https://example.test"]')
    config = Settings(_env_file=None)

    assert config.ENVIRONMENT == "test"
    assert config.PORT == 8123
    assert config.BACKEND_CORS_ORIGINS == ["https://example.test"]


def test_sync_database_url_environment_value_is_normalized(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgresql+asyncpg://user:secure-password@localhost/reproforge",
    )
    monkeypatch.setenv(
        "SYNC_DATABASE_URL",
        "postgresql://user:secure-password@localhost/reproforge",
    )

    config = Settings(_env_file=None)

    assert make_url(config.database_url).drivername == "postgresql+asyncpg"
    assert make_url(config.sync_database_url).drivername == "postgresql+psycopg2"


def test_neon_connection_options_are_normalized_for_asyncpg() -> None:
    config = Settings(
        _env_file=None,
        DATABASE_URL=(
            "postgresql+asyncpg://user:secure-password@ep-example-pooler.region."
            "neon.tech/reproforge?sslmode=require&channel_binding=require"
        ),
    )

    async_url = make_url(config.database_url)
    sync_url = make_url(config.sync_database_url)
    engine = create_async_engine(config.database_url)
    try:
        _, connect_kwargs = engine.dialect.create_connect_args(async_url)
    finally:
        engine.sync_engine.dispose()

    assert async_url.query == {"ssl": "require"}
    assert connect_kwargs["ssl"] == "require"
    assert "sslmode" not in connect_kwargs
    assert "channel_binding" not in connect_kwargs
    assert sync_url.drivername == "postgresql+psycopg2"
    assert sync_url.query == {
        "sslmode": "require",
        "channel_binding": "require",
    }


def test_database_url_rejects_conflicting_ssl_options() -> None:
    with pytest.raises(ValidationError, match="both ssl and sslmode"):
        Settings(
            _env_file=None,
            DATABASE_URL=(
                "postgresql+asyncpg://user:secure-password@db/reproforge"
                "?ssl=require&sslmode=require"
            ),
        )


def test_production_requires_explicit_database_and_jwt_configuration() -> None:
    with pytest.raises(ValidationError, match="Production requires"):
        Settings(_env_file=None, ENVIRONMENT="production")


def test_production_accepts_explicit_secure_configuration() -> None:
    config = Settings(
        _env_file=None,
        ENVIRONMENT="production",
        DATABASE_URL=SecretStr(
            "postgresql+asyncpg://reproforge:strong-db-secret@db/reproforge"
        ),
        JWT_SECRET_KEY=SecretStr("secure-production-jwt-secret-value-32+"),
    )

    assert config.ENVIRONMENT == "production"
    assert make_url(config.sync_database_url).drivername == "postgresql+psycopg2"


def test_production_rejects_placeholder_jwt_secret() -> None:
    with pytest.raises(ValidationError, match="placeholder"):
        Settings(
            _env_file=None,
            ENVIRONMENT="production",
            DATABASE_URL="postgresql+asyncpg://user:password@db/reproforge",
            JWT_SECRET_KEY="replace-with-a-secure-random-secret-key-at-least-32-chars",
        )


def test_production_rejects_sample_database_password() -> None:
    with pytest.raises(ValidationError, match="database credentials"):
        Settings(
            _env_file=None,
            ENVIRONMENT="production",
            DATABASE_URL=(
                "postgresql+asyncpg://user:postgrespassword@db/reproforge"
            ),
            JWT_SECRET_KEY="secure-production-jwt-secret-value-32+",
        )


def test_unsupported_jwt_algorithm_is_rejected() -> None:
    with pytest.raises(ValidationError, match="JWT_ALGORITHM"):
        Settings(_env_file=None, JWT_ALGORITHM="none")


def test_default_access_token_lifetime_is_thirty_minutes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("ACCESS_TOKEN_EXPIRE_MINUTES", raising=False)

    assert Settings(_env_file=None).ACCESS_TOKEN_EXPIRE_MINUTES == 30


def test_gemini_analysis_limits_and_timeout_are_configurable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("GEMINI_TIMEOUT_SECONDS", "12")
    monkeypatch.setenv("GEMINI_MAX_INPUT_BYTES", "64000")
    monkeypatch.setenv("GEMINI_MAX_EVIDENCE_COUNT", "5")
    config = Settings(_env_file=None)

    assert config.GEMINI_TIMEOUT_SECONDS == 12
    assert config.GEMINI_MAX_INPUT_BYTES == 64_000
    assert config.GEMINI_MAX_EVIDENCE_COUNT == 5


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("GEMINI_TIMEOUT_SECONDS", 0),
        ("GEMINI_MAX_INPUT_BYTES", 0),
        ("GEMINI_MAX_EVIDENCE_COUNT", 0),
    ],
)
def test_gemini_analysis_limits_must_be_positive(field: str, value: int) -> None:
    with pytest.raises(ValidationError, match=field):
        Settings(_env_file=None, **{field: value})
