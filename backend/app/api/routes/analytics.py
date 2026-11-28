from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.workspaces import get_workspace_membership
from app.db.models import WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.analytics import WorkspaceAnalyticsResponse
from app.services import investigations as investigation_service

router = APIRouter(
    prefix="/workspaces",
    tags=["Workspace Analytics"],
    responses={401: {"description": "Bearer authentication required"}},
)


@router.get(
    "/{workspace_id}/analytics/summary",
    response_model=WorkspaceAnalyticsResponse,
    summary="Get workspace investigation aggregates",
    description="Counts all matching workspace records directly in PostgreSQL.",
)
async def workspace_analytics_summary(
    workspace_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> WorkspaceAnalyticsResponse:
    return await investigation_service.workspace_analytics(
        session,
        workspace_id,
    )
