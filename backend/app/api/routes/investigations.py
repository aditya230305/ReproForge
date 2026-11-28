from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.auth import get_current_user
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import (
    get_workspace_membership,
    require_workspace_contributor,
    require_workspace_editor,
)
from app.db.models import Investigation, User, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.investigation import (
    InvestigationCreate,
    InvestigationResponse,
    InvestigationSeverity,
    InvestigationStatus,
    InvestigationUpdate,
)
from app.schemas.analytics import InvestigationSearchResponse
from app.services import investigations as investigation_service
from app.services.exceptions import DatabaseConflict

router = APIRouter(
    prefix="/workspaces",
    tags=["Investigations"],
    responses={401: {"description": "Bearer authentication required"}},
)


@router.post(
    "/{workspace_id}/investigations",
    response_model=InvestigationResponse,
    status_code=http_status.HTTP_201_CREATED,
    responses={
        403: {"description": "Workspace membership does not permit creation"},
        404: {"description": "Workspace not found"},
    },
    summary="Create an investigation",
    description=(
        "Requires a workspace owner, admin, or member. New investigations always "
        "start with status `open`; the creator and workspace come from the request context."
    ),
)
async def create_investigation(
    workspace_id: UUID,
    request: InvestigationCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Investigation:
    try:
        return await investigation_service.create_investigation(
            session,
            workspace_id,
            current_user.id,
            request,
        )
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The investigation conflicts with existing database state",
        ) from exc


@router.get(
    "/{workspace_id}/investigations",
    response_model=list[InvestigationResponse],
    responses={
        404: {"description": "Workspace not found"},
    },
    summary="List workspace investigations",
    description=(
        "Requires workspace membership. Results are ordered newest first; "
        "`limit` is 1-100 and `offset` is zero or greater."
    ),
)
async def list_investigations(
    workspace_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100, description="Maximum results")] = 50,
    offset: Annotated[int, Query(ge=0, description="Results to skip")] = 0,
    status_filter: Annotated[
        InvestigationStatus | None,
        Query(alias="status", description="Filter by investigation status"),
    ] = None,
    severity: Annotated[
        InvestigationSeverity | None,
        Query(description="Filter by investigation severity"),
    ] = None,
) -> list[Investigation]:
    return await investigation_service.list_investigations(
        session,
        workspace_id,
        limit=limit,
        offset=offset,
        status_filter=status_filter,
        severity_filter=severity,
    )


@router.get(
    "/{workspace_id}/investigations/search",
    response_model=InvestigationSearchResponse,
    summary="Search workspace investigations",
    description=(
        "Searches and filters the full workspace dataset, returning a paginated "
        "page and exact total count."
    ),
)
async def search_workspace_investigations(
    workspace_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0)] = 0,
    status_filter: Annotated[
        InvestigationStatus | None,
        Query(alias="status"),
    ] = None,
    severity: InvestigationSeverity | None = None,
    search: Annotated[str | None, Query(min_length=1, max_length=200)] = None,
    created_after: datetime | None = None,
    created_before: datetime | None = None,
) -> InvestigationSearchResponse:
    if (
        created_after is not None
        and created_before is not None
        and created_after > created_before
    ):
        raise HTTPException(
            status_code=http_status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="created_after must not be later than created_before",
        )
    items, total = await investigation_service.search_investigations(
        session,
        workspace_id,
        limit=limit,
        offset=offset,
        status_filter=status_filter,
        severity_filter=severity,
        search=search,
        created_after=created_after,
        created_before=created_before,
    )
    return InvestigationSearchResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{workspace_id}/investigations/{investigation_id}",
    response_model=InvestigationResponse,
    responses={
        404: {"description": "Workspace or investigation not found"},
    },
    summary="Get an investigation",
    description="Requires workspace membership and an investigation in that workspace.",
)
async def get_investigation(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
) -> Investigation:
    return investigation


@router.patch(
    "/{workspace_id}/investigations/{investigation_id}",
    response_model=InvestigationResponse,
    responses={
        403: {"description": "Workspace membership does not permit updates"},
        404: {"description": "Workspace or investigation not found"},
        409: {"description": "Database constraint conflict"},
    },
    summary="Update an investigation",
    description=(
        "Requires a workspace owner, admin, or member. Only title, description, "
        "severity, and status are editable."
    ),
)
async def update_investigation(
    request: InvestigationUpdate,
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Investigation:
    try:
        return await investigation_service.update_investigation(
            session,
            investigation,
            request,
        )
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The investigation conflicts with existing database state",
        ) from exc


@router.delete(
    "/{workspace_id}/investigations/{investigation_id}",
    status_code=http_status.HTTP_204_NO_CONTENT,
    responses={
        403: {"description": "Only owners and admins may delete investigations"},
        404: {"description": "Workspace or investigation not found"},
        409: {"description": "Database constraint conflict"},
    },
    summary="Delete an investigation and its evidence",
    description=(
        "Restricted to workspace owners and admins. Deleting the investigation "
        "also deletes its evidence records through the configured cascade."
    ),
)
async def delete_investigation(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_editor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Response:
    try:
        await investigation_service.delete_investigation(session, investigation)
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The investigation conflicts with existing database state",
        ) from exc
    return Response(status_code=http_status.HTTP_204_NO_CONTENT)
