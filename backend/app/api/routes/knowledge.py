from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from fastapi import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.auth import get_current_user
from app.api.deps.workspaces import (
    get_workspace_membership,
    require_workspace_contributor,
    require_workspace_editor,
)
from app.core.config import settings
from app.db.models import KnowledgeDocument, User, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.knowledge import (
    KnowledgeDocumentListResponse,
    KnowledgeDocumentResponse,
    KnowledgeSearchRequest,
    KnowledgeSearchResponse,
)
from app.services.knowledge import documents as document_service
from app.services.knowledge.exceptions import KnowledgeError
from app.services.knowledge.retrieval import search_knowledge

router = APIRouter(
    prefix="/workspaces/{workspace_id}/knowledge",
    tags=["Workspace Knowledge"],
    responses={401: {"description": "Bearer authentication required"}},
)


@router.post(
    "/documents",
    response_model=KnowledgeDocumentResponse,
    status_code=http_status.HTTP_201_CREATED,
    responses={
        403: {"description": "Workspace membership does not permit uploads"},
        404: {"description": "Workspace not found"},
        409: {"description": "Duplicate document in workspace"},
        413: {"description": "Uploaded document exceeds configured limits"},
        422: {"description": "Unsupported or unreadable document"},
        503: {"description": "Embedding model unavailable"},
    },
    summary="Upload a workspace knowledge document",
)
async def upload_document(
    workspace_id: UUID,
    file: Annotated[UploadFile, File()],
    current_user: Annotated[User, Depends(get_current_user)],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> KnowledgeDocument:
    data = await file.read(settings.MAX_KNOWLEDGE_FILE_BYTES + 1)
    if len(data) > settings.MAX_KNOWLEDGE_FILE_BYTES:
        raise HTTPException(
            status_code=http_status.HTTP_413_CONTENT_TOO_LARGE,
            detail="The uploaded document exceeds the configured size limit.",
        )
    try:
        return await document_service.ingest_document(
            session,
            workspace_id=workspace_id,
            uploaded_by_user_id=current_user.id,
            filename=file.filename,
            content_type=file.content_type,
            data=data,
        )
    except KnowledgeError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.public_message,
        ) from None


@router.get(
    "/documents",
    response_model=KnowledgeDocumentListResponse,
    summary="List workspace knowledge documents",
)
async def list_documents(
    workspace_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> KnowledgeDocumentListResponse:
    documents = await document_service.list_documents(
        session,
        workspace_id,
        limit=limit,
        offset=offset,
    )
    return KnowledgeDocumentListResponse(
        items=documents,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/documents/{document_id}",
    response_model=KnowledgeDocumentResponse,
    summary="Get workspace knowledge document status",
)
async def get_document(
    workspace_id: UUID,
    document_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> KnowledgeDocument:
    document = await document_service.get_document(
        session,
        workspace_id,
        document_id,
    )
    if document is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Knowledge document not found",
        )
    return document


@router.delete(
    "/documents/{document_id}",
    status_code=http_status.HTTP_204_NO_CONTENT,
    responses={
        403: {"description": "Only workspace owners and admins may delete documents"},
        404: {"description": "Knowledge document not found"},
    },
    summary="Delete a workspace knowledge document",
)
async def delete_document(
    workspace_id: UUID,
    document_id: UUID,
    _: Annotated[WorkspaceMembership, Depends(require_workspace_editor)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Response:
    document = await document_service.get_document(
        session,
        workspace_id,
        document_id,
    )
    if document is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Knowledge document not found",
        )
    await document_service.delete_document(session, document)
    return Response(status_code=http_status.HTTP_204_NO_CONTENT)


@router.post(
    "/search",
    response_model=KnowledgeSearchResponse,
    summary="Search workspace knowledge",
)
async def search_documents(
    workspace_id: UUID,
    request: KnowledgeSearchRequest,
    _: Annotated[WorkspaceMembership, Depends(get_workspace_membership)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> KnowledgeSearchResponse:
    try:
        results = await search_knowledge(
            session,
            workspace_id,
            request.query,
            top_k=request.top_k,
        )
    except KnowledgeError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.public_message,
        ) from None
    return KnowledgeSearchResponse(results=results, query=request.query)
