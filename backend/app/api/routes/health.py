from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    version: str
    service: str


@router.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "version": "1.0.0",
        "service": "ReproForge API",
    }


@router.get("/health/ready", tags=["Health"])
async def readiness_check():
    return {
        "status": "ready",
        "database": "connected",
        "engine": "active",
    }
