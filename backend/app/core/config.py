from pathlib import Path
from typing import Literal, Self

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url
from sqlalchemy.exc import ArgumentError

BACKEND_ROOT = Path(__file__).resolve().parents[2]
REPOSITORY_ROOT = BACKEND_ROOT.parent


class Settings(BaseSettings):
    PROJECT_NAME: str = "ReproForge API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: SecretStr = SecretStr("postgrespassword")
    POSTGRES_DB: str = "reproforge"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    DATABASE_URL: SecretStr | None = None
    SYNC_DATABASE_URL: SecretStr | None = None

    JWT_SECRET_KEY: SecretStr = SecretStr(
        "development-only-change-before-production"
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    GEMINI_API_KEY: SecretStr | None = None
    GEMINI_MODEL: str = "gemini-3.8-flash"
    GEMINI_FALLBACK_MODELS: str = "gemini-3.5-flash-lite"
    GEMINI_TIMEOUT_SECONDS: int = 45
    GROQ_API_KEY: SecretStr | None = None
    GROQ_MODEL: str = "openai/gpt-oss-20b"
    GROQ_TIMEOUT_SECONDS: int = 45
    AI_PROVIDER: Literal["auto", "gemini", "groq"] = "auto"
    GEMINI_MAX_INPUT_BYTES: int = 131_072
    GEMINI_MAX_EVIDENCE_COUNT: int = 10
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    VECTOR_DIMENSION: int = 384
    MAX_KNOWLEDGE_FILE_BYTES: int = 5_242_880
    MAX_KNOWLEDGE_PDF_PAGES: int = 200
    MAX_KNOWLEDGE_TEXT_CHARACTERS: int = 1_000_000
    MAX_KNOWLEDGE_CHUNKS_PER_DOCUMENT: int = 2_000
    KNOWLEDGE_CHUNK_TARGET_TOKENS: int = 800
    KNOWLEDGE_CHUNK_OVERLAP_TOKENS: int = 120
    KNOWLEDGE_EMBEDDING_BATCH_SIZE: int = 32
    KNOWLEDGE_RETRIEVAL_TOP_K: int = 5
    KNOWLEDGE_SIMILARITY_THRESHOLD: float = 0.25
    AI_REQUESTS_PER_HOUR: int = 20

    model_config = SettingsConfigDict(
        env_file=(
            str(REPOSITORY_ROOT / ".env"),
            str(BACKEND_ROOT / ".env"),
        ),
        case_sensitive=True,
        extra="ignore",
    )

    @model_validator(mode="after")
    def configure_database_urls(self) -> Self:
        if self.DATABASE_URL is None:
            async_url = URL.create(
                drivername="postgresql+asyncpg",
                username=self.POSTGRES_USER,
                password=self.POSTGRES_PASSWORD.get_secret_value(),
                host=self.POSTGRES_HOST,
                port=self.POSTGRES_PORT,
                database=self.POSTGRES_DB,
            )
            self.DATABASE_URL = SecretStr(
                async_url.render_as_string(hide_password=False)
            )

        try:
            configured_async_url = make_url(self.DATABASE_URL.get_secret_value())
        except ArgumentError as exc:
            raise ValueError("DATABASE_URL is not a valid SQLAlchemy URL") from exc
        if configured_async_url.drivername != "postgresql+asyncpg":
            raise ValueError("DATABASE_URL must use the postgresql+asyncpg driver")
        if not configured_async_url.host or not configured_async_url.database:
            raise ValueError("DATABASE_URL must include a host and database name")

        if self.SYNC_DATABASE_URL is None:
            sync_url = configured_async_url.set(drivername="postgresql+psycopg2")
            self.SYNC_DATABASE_URL = SecretStr(
                sync_url.render_as_string(hide_password=False)
            )
        else:
            try:
                sync_url = make_url(self.SYNC_DATABASE_URL.get_secret_value())
            except ArgumentError as exc:
                raise ValueError(
                    "SYNC_DATABASE_URL is not a valid SQLAlchemy URL"
                ) from exc
            if sync_url.drivername == "postgresql":
                sync_url = sync_url.set(drivername="postgresql+psycopg2")
                self.SYNC_DATABASE_URL = SecretStr(
                    sync_url.render_as_string(hide_password=False)
                )
            elif sync_url.drivername != "postgresql+psycopg2":
                raise ValueError(
                    "SYNC_DATABASE_URL must use the postgresql+psycopg2 driver"
                )
            if not sync_url.host or not sync_url.database:
                raise ValueError(
                    "SYNC_DATABASE_URL must include a host and database name"
                )

        # Neon adds libpq options that asyncpg's dialect passes through as kwargs.
        async_query = dict(configured_async_url.query)
        sslmode = async_query.pop("sslmode", None)
        async_query.pop("channel_binding", None)
        if sslmode is not None:
            if "ssl" in async_query:
                raise ValueError("DATABASE_URL must not include both ssl and sslmode")
            async_query["ssl"] = sslmode
        async_url = configured_async_url.set(query=async_query)
        if async_url != configured_async_url:
            self.DATABASE_URL = SecretStr(
                async_url.render_as_string(hide_password=False)
            )

        if self.VECTOR_DIMENSION != 384:
            raise ValueError("VECTOR_DIMENSION must be 384 for the configured vector schema")
        if self.PORT < 1 or self.PORT > 65535:
            raise ValueError("PORT must be between 1 and 65535")
        if self.POSTGRES_PORT < 1 or self.POSTGRES_PORT > 65535:
            raise ValueError("POSTGRES_PORT must be between 1 and 65535")
        if self.ACCESS_TOKEN_EXPIRE_MINUTES < 1:
            raise ValueError("ACCESS_TOKEN_EXPIRE_MINUTES must be greater than zero")
        if self.GEMINI_TIMEOUT_SECONDS < 1:
            raise ValueError("GEMINI_TIMEOUT_SECONDS must be greater than zero")
        if self.GEMINI_MAX_INPUT_BYTES < 1:
            raise ValueError("GEMINI_MAX_INPUT_BYTES must be greater than zero")
        if self.GEMINI_MAX_EVIDENCE_COUNT < 1:
            raise ValueError("GEMINI_MAX_EVIDENCE_COUNT must be greater than zero")
        if self.MAX_KNOWLEDGE_FILE_BYTES < 1:
            raise ValueError("MAX_KNOWLEDGE_FILE_BYTES must be greater than zero")
        if self.MAX_KNOWLEDGE_PDF_PAGES < 1:
            raise ValueError("MAX_KNOWLEDGE_PDF_PAGES must be greater than zero")
        if self.MAX_KNOWLEDGE_TEXT_CHARACTERS < 1:
            raise ValueError("MAX_KNOWLEDGE_TEXT_CHARACTERS must be greater than zero")
        if self.MAX_KNOWLEDGE_CHUNKS_PER_DOCUMENT < 1:
            raise ValueError("MAX_KNOWLEDGE_CHUNKS_PER_DOCUMENT must be greater than zero")
        if self.KNOWLEDGE_CHUNK_TARGET_TOKENS < 1:
            raise ValueError("KNOWLEDGE_CHUNK_TARGET_TOKENS must be greater than zero")
        if (
            self.KNOWLEDGE_CHUNK_OVERLAP_TOKENS < 0
            or self.KNOWLEDGE_CHUNK_OVERLAP_TOKENS >= self.KNOWLEDGE_CHUNK_TARGET_TOKENS
        ):
            raise ValueError(
                "KNOWLEDGE_CHUNK_OVERLAP_TOKENS must be non-negative and smaller "
                "than KNOWLEDGE_CHUNK_TARGET_TOKENS"
            )
        if self.KNOWLEDGE_EMBEDDING_BATCH_SIZE < 1:
            raise ValueError("KNOWLEDGE_EMBEDDING_BATCH_SIZE must be greater than zero")
        if self.KNOWLEDGE_RETRIEVAL_TOP_K < 1:
            raise ValueError("KNOWLEDGE_RETRIEVAL_TOP_K must be greater than zero")
        if not 0 <= self.KNOWLEDGE_SIMILARITY_THRESHOLD <= 1:
            raise ValueError("KNOWLEDGE_SIMILARITY_THRESHOLD must be between 0 and 1")
        if self.AI_REQUESTS_PER_HOUR < 1:
            raise ValueError("AI_REQUESTS_PER_HOUR must be greater than zero")
        if self.JWT_ALGORITHM not in {"HS256", "HS384", "HS512"}:
            raise ValueError("JWT_ALGORITHM must be a supported HMAC algorithm")

        if self.ENVIRONMENT.lower() == "production":
            supplied = self.model_fields_set
            has_explicit_database = "DATABASE_URL" in supplied or {
                "POSTGRES_USER",
                "POSTGRES_PASSWORD",
                "POSTGRES_DB",
                "POSTGRES_HOST",
            }.issubset(supplied)
            jwt_secret = self.JWT_SECRET_KEY.get_secret_value()
            if not has_explicit_database:
                raise ValueError(
                    "Production requires DATABASE_URL or explicit PostgreSQL credentials"
                )
            if "JWT_SECRET_KEY" not in supplied or len(jwt_secret) < 32:
                raise ValueError(
                    "Production requires an explicit JWT_SECRET_KEY of at least 32 characters"
                )
            if jwt_secret.startswith(
                ("development-only-", "replace-with-", "reproforge-super-secret")
            ):
                raise ValueError("JWT_SECRET_KEY must not be a placeholder")
            database_urls = (async_url, sync_url)
            if any(
                database_url.password
                and database_url.password.lower()
                in {
                    "password",
                    "postgrespassword",
                    "replace-with-a-secure-password",
                }
                for database_url in database_urls
            ):
                raise ValueError(
                    "Production database credentials must not be placeholders"
                )
            if self.DEBUG:
                raise ValueError("DEBUG must be false in production")
            if "*" in self.BACKEND_CORS_ORIGINS:
                raise ValueError("Production CORS origins must not contain '*'")

        return self

    @property
    def database_url(self) -> str:
        assert self.DATABASE_URL is not None
        return self.DATABASE_URL.get_secret_value()

    @property
    def sync_database_url(self) -> str:
        assert self.SYNC_DATABASE_URL is not None
        return self.SYNC_DATABASE_URL.get_secret_value()


settings = Settings()
