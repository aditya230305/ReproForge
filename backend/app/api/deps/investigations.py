from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.workspaces import get_workspace_membership
from app.db.models import Investigation, WorkspaceMembership
from app.db.session import get_db_session
from app.services.investigations import get_investigation


async def get_workspace_investigation(
    workspace_id: UUID,
    investigation_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Investigation:
    investigation = await get_investigation(
        session,
        workspace_id,
        investigation_id,
    )
    if investigation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investigation not found",
        )
    return investigation
