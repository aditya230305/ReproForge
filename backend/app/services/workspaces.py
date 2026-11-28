from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import User, Workspace, WorkspaceMembership
from app.schemas.workspace import WorkspaceCreate, WorkspaceUpdate


async def create_workspace(
    session: AsyncSession,
    owner: User,
    request: WorkspaceCreate,
) -> Workspace:
    workspace = Workspace(name=request.name, owner_id=owner.id)
    session.add(workspace)
    await session.flush()
    session.add(
        WorkspaceMembership(
            user_id=owner.id,
            workspace_id=workspace.id,
            role="owner",
        )
    )
    await session.commit()
    await session.refresh(workspace)
    return workspace


async def list_workspaces(
    session: AsyncSession,
    user_id: UUID,
) -> list[Workspace]:
    result = await session.scalars(
        select(Workspace)
        .join(
            WorkspaceMembership,
            WorkspaceMembership.workspace_id == Workspace.id,
        )
        .where(WorkspaceMembership.user_id == user_id)
        .order_by(Workspace.created_at.desc())
    )
    return list(result.all())


async def get_workspace_membership(
    session: AsyncSession,
    workspace_id: UUID,
    user_id: UUID,
) -> WorkspaceMembership | None:
    return await session.scalar(
        select(WorkspaceMembership)
        .options(selectinload(WorkspaceMembership.workspace))
        .where(
            WorkspaceMembership.workspace_id == workspace_id,
            WorkspaceMembership.user_id == user_id,
        )
    )


async def update_workspace(
    session: AsyncSession,
    workspace: Workspace,
    request: WorkspaceUpdate,
) -> Workspace:
    if request.name is None:
        raise ValueError("A non-empty workspace name is required")
    workspace.name = request.name
    await session.commit()
    await session.refresh(workspace)
    return workspace


async def list_workspace_members(
    session: AsyncSession,
    workspace_id: UUID,
) -> list[WorkspaceMembership]:
    result = await session.scalars(
        select(WorkspaceMembership)
        .options(selectinload(WorkspaceMembership.user))
        .where(WorkspaceMembership.workspace_id == workspace_id)
        .order_by(WorkspaceMembership.created_at)
    )
    return list(result.all())
