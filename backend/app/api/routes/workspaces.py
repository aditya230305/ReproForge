from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.auth import get_current_user
from app.api.deps.workspaces import (
    get_workspace_membership,
    require_workspace_editor,
)
from app.db.models import User, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.workspace import (
    WorkspaceCreate,
    WorkspaceMemberResponse,
    WorkspaceResponse,
    WorkspaceUpdate,
)
from app.services import workspaces as workspace_service

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.post(
    "",
    response_model=WorkspaceResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_workspace(
    request: WorkspaceCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> WorkspaceResponse:
    return await workspace_service.create_workspace(session, current_user, request)


@router.get("", response_model=list[WorkspaceResponse])
async def list_workspaces(
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> list[WorkspaceResponse]:
    return await workspace_service.list_workspaces(session, current_user.id)


@router.get(
    "/{workspace_id}",
    response_model=WorkspaceResponse,
)
async def get_workspace(
    membership: Annotated[
        WorkspaceMembership,
        Depends(get_workspace_membership),
    ],
) -> WorkspaceResponse:
    return WorkspaceResponse.model_validate(membership.workspace)


@router.patch(
    "/{workspace_id}",
    response_model=WorkspaceResponse,
)
async def update_workspace(
    request: WorkspaceUpdate,
    membership: Annotated[
        WorkspaceMembership,
        Depends(require_workspace_editor),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> WorkspaceResponse:
    return await workspace_service.update_workspace(
        session,
        membership.workspace,
        request,
    )


@router.get(
    "/{workspace_id}/members",
    response_model=list[WorkspaceMemberResponse],
)
async def list_workspace_members(
    workspace_id: UUID,
    _: Annotated[
        WorkspaceMembership,
        Depends(get_workspace_membership),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> list[WorkspaceMemberResponse]:
    memberships = await workspace_service.list_workspace_members(
        session,
        workspace_id,
    )
    return [
        WorkspaceMemberResponse(
            id=membership.id,
            user_id=membership.user_id,
            full_name=membership.user.full_name,
            email=membership.user.email,
            role=membership.role,
            created_at=membership.created_at,
        )
        for membership in memberships
    ]
