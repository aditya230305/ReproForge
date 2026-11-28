from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.auth import get_current_user
from app.db.models import User, WorkspaceMembership
from app.db.session import get_db_session
from app.services.workspaces import get_workspace_membership as find_membership


async def get_workspace_membership(
    workspace_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> WorkspaceMembership:
    membership = await find_membership(
        session,
        workspace_id,
        current_user.id,
    )
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found",
        )
    return membership


def _validate_membership_owner(
    membership: WorkspaceMembership,
    current_user: User,
) -> bool:
    is_owner = membership.workspace.owner_id == current_user.id
    if membership.role == "owner" and not is_owner:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workspace owner role is invalid",
        )
    if is_owner and membership.role != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workspace owner membership is invalid",
        )
    return is_owner


def require_workspace_contributor(
    membership: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> WorkspaceMembership:
    _validate_membership_owner(membership, current_user)
    if membership.role not in {"owner", "admin", "member"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workspace contributor role required",
        )
    return membership


def require_workspace_editor(
    membership: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> WorkspaceMembership:
    is_owner = _validate_membership_owner(membership, current_user)
    if not is_owner and membership.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workspace administrator role required",
        )
    return membership
