import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.services.knowledge.embeddings import is_embedding_model_loaded
from app.db.session import get_db_session

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Health"])


class HealthResponse(BaseModel):
    status: str
    version: str
    service: str


class ReadinessResponse(BaseModel):
    status: str
    database: str


class AIHealthResponse(BaseModel):
    gemini_configured: bool
    embedding_model_loaded: bool


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(
        status="alive",
        version=settings.VERSION,
        service=settings.PROJECT_NAME,
    )


@router.get("/ready", response_model=ReadinessResponse)
@router.get("/health/ready", response_model=ReadinessResponse, include_in_schema=False)
async def readiness_check(
    session: AsyncSession = Depends(get_db_session),
) -> ReadinessResponse:
    try:
        await session.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.warning("Database readiness probe failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "not_ready", "database": "unavailable"},
        ) from exc

    return ReadinessResponse(status="ready", database="connected")


@router.get("/health/ai", response_model=AIHealthResponse)
async def ai_health_check() -> AIHealthResponse:
    key = settings.GEMINI_API_KEY
    gemini_configured = bool(
        key
        and key.get_secret_value().strip().lower()
        not in {
            "",
            "your_gemini_api_key_here",
            "your_api_key",
            "replace-with-a-secure-api-key",
        }
    )
    return AIHealthResponse(
        gemini_configured=gemini_configured,
        embedding_model_loaded=is_embedding_model_loaded(),
    )
