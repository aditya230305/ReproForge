from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import (
    require_workspace_contributor,
    require_workspace_editor,
)
from app.db.models import Evidence, Investigation, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.evidence import EvidenceCreate, EvidenceResponse, EvidenceUpdate
from app.services import evidence as evidence_service
from app.services.exceptions import DatabaseConflict

router = APIRouter(
    prefix="/workspaces",
    tags=["Evidence"],
    responses={401: {"description": "Bearer authentication required"}},
)


@router.post(
    "/{workspace_id}/investigations/{investigation_id}/evidence",
    response_model=EvidenceResponse,
    status_code=http_status.HTTP_201_CREATED,
    responses={
        403: {"description": "Workspace membership does not permit evidence creation"},
        404: {"description": "Workspace or investigation not found"},
        409: {"description": "Database constraint conflict"},
    },
    summary="Add text evidence to an investigation",
    description=(
        "Creates a text-only evidence record. Content is limited to 1,000,000 "
        "UTF-8 bytes and metadata to 65,536 UTF-8 bytes. Binary upload is not supported."
    ),
)
async def create_evidence(
    request: EvidenceCreate,
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Evidence:
    try:
        return await evidence_service.create_evidence(session, investigation, request)
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The evidence conflicts with existing database state",
        ) from exc


@router.get(
    "/{workspace_id}/investigations/{investigation_id}/evidence",
    response_model=list[EvidenceResponse],
    responses={404: {"description": "Workspace or investigation not found"}},
    summary="List investigation evidence",
    description=(
        "Requires workspace membership. Results are ordered newest first; "
        "`limit` is 1-100 and `offset` is zero or greater."
    ),
)
async def list_evidence(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100, description="Maximum results")] = 50,
    offset: Annotated[int, Query(ge=0, description="Results to skip")] = 0,
) -> list[Evidence]:
    return await evidence_service.list_evidence(
        session,
        investigation.id,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}",
    response_model=EvidenceResponse,
    responses={
        404: {"description": "Workspace, investigation, or evidence not found"},
    },
    summary="Get investigation evidence",
    description=(
        "Requires workspace membership and verifies that the evidence belongs "
        "to the investigation in the URL."
    ),
)
async def get_evidence(
    evidence_id: UUID,
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Evidence:
    evidence = await evidence_service.get_evidence(
        session,
        investigation.id,
        evidence_id,
    )
    if evidence is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Evidence not found",
        )
    return evidence


@router.patch(
    "/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}",
    response_model=EvidenceResponse,
    responses={
        403: {"description": "Workspace membership does not permit evidence updates"},
        404: {"description": "Workspace, investigation, or evidence not found"},
        409: {"description": "Database constraint conflict"},
    },
    summary="Update investigation evidence",
    description=(
        "Requires a workspace owner, admin, or member. Evidence identifiers, "
        "investigation links, uploader details, and timestamps are not editable."
    ),
)
async def update_evidence(
    evidence_id: UUID,
    request: EvidenceUpdate,
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Evidence:
    evidence = await evidence_service.get_evidence(
        session,
        investigation.id,
        evidence_id,
    )
    if evidence is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Evidence not found",
        )
    try:
        return await evidence_service.update_evidence(session, evidence, request)
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The evidence conflicts with existing database state",
        ) from exc


@router.delete(
    "/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}",
    status_code=http_status.HTTP_204_NO_CONTENT,
    responses={
        403: {"description": "Only owners and admins may delete evidence"},
        404: {"description": "Workspace, investigation, or evidence not found"},
        409: {"description": "Database constraint conflict"},
    },
    summary="Delete investigation evidence",
    description=(
        "Restricted to workspace owners and admins. The evidence must belong "
        "to the investigation in the URL."
    ),
)
async def delete_evidence(
    evidence_id: UUID,
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_editor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Response:
    evidence = await evidence_service.get_evidence(
        session,
        investigation.id,
        evidence_id,
    )
    if evidence is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Evidence not found",
        )
    try:
        await evidence_service.delete_evidence(session, evidence)
    except DatabaseConflict as exc:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="The evidence conflicts with existing database state",
        ) from exc
    return Response(status_code=http_status.HTTP_204_NO_CONTENT)
