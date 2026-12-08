from typing import Annotated
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps.auth import get_current_user
from app.api.deps.analysis import get_analysis_provider
from app.api.deps.investigations import get_workspace_investigation
from app.api.deps.workspaces import require_workspace_contributor
from app.db.models import AnalysisRun, Investigation, User, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.analysis import AnalysisRunResponse
from app.schemas.test_case import (
    AnalysisTestCaseResponse,
    TestCaseVerificationCreate,
    TestCaseVerificationListResponse,
    TestCaseVerificationResponse,
)
from app.services.ai import analysis as analysis_service
from app.services import test_cases as test_case_service
from app.services.ai.exceptions import AnalysisError
from app.services.ai.provider import AnalysisProvider

router = APIRouter(
    prefix="/workspaces",
    tags=["Investigation Analysis"],
    responses={401: {"description": "Bearer authentication required"}},
)


@router.post(
    "/{workspace_id}/investigations/{investigation_id}/analyze",
    response_model=AnalysisRunResponse,
    status_code=http_status.HTTP_201_CREATED,
    responses={
        403: {"description": "Workspace membership does not permit analysis"},
        404: {"description": "Workspace or investigation not found"},
        409: {"description": "An analysis is already running"},
        413: {"description": "Analysis input exceeds configured limits"},
        422: {"description": "Usable evidence is required"},
        429: {"description": "Analysis rate limit reached"},
        502: {"description": "The AI provider returned an invalid response"},
        503: {"description": "Gemini is unavailable or not configured"},
        504: {"description": "Gemini request timed out"},
    },
    summary="Analyze an investigation",
    description=(
        "Creates a new, evidence-grounded analysis run. Requires a workspace "
        "owner, admin, or member. Evidence is sent to the configured Gemini provider."
    ),
)
async def analyze_investigation(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    provider: Annotated[AnalysisProvider, Depends(get_analysis_provider)],
) -> AnalysisRun:
    try:
        return await analysis_service.analyze_investigation(
            session,
            investigation,
            provider,
            current_user.id,
        )
    except AnalysisError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.public_message,
        ) from exc


@router.get(
    "/{workspace_id}/investigations/{investigation_id}/analyses",
    response_model=list[AnalysisRunResponse],
    summary="List investigation analysis history",
    description="Requires workspace membership and returns the newest analysis runs first.",
)
async def list_investigation_analyses(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[AnalysisRun]:
    return await analysis_service.list_analysis_runs(
        session,
        investigation.id,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{workspace_id}/investigations/{investigation_id}/test-cases",
    response_model=list[AnalysisTestCaseResponse],
    summary="List generated test-case suggestions",
    description="Returns suggestions only. The API never executes generated test code.",
)
async def list_investigation_test_cases(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[AnalysisTestCaseResponse]:
    return await test_case_service.list_test_cases(
        session,
        investigation.id,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{workspace_id}/investigations/{investigation_id}/test-cases/"
    "{test_case_id}/verifications",
    response_model=TestCaseVerificationListResponse,
    summary="List manual test-case verification history",
)
async def list_test_case_verifications(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    test_case_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TestCaseVerificationListResponse:
    test_case = await test_case_service.get_test_case(
        session,
        investigation.id,
        test_case_id,
    )
    if test_case is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Test case not found",
        )
    items = await test_case_service.list_verifications(
        session,
        test_case.id,
        limit=limit,
        offset=offset,
    )
    return TestCaseVerificationListResponse(
        items=items,
        limit=limit,
        offset=offset,
    )


@router.post(
    "/{workspace_id}/investigations/{investigation_id}/test-cases/"
    "{test_case_id}/verifications",
    response_model=TestCaseVerificationResponse,
    status_code=http_status.HTTP_201_CREATED,
    summary="Record a manual test-case verification",
    description=(
        "Appends a user-reported outcome. Generated test code is never executed."
    ),
)
async def create_test_case_verification(
    investigation: Annotated[
        Investigation,
        Depends(get_workspace_investigation),
    ],
    test_case_id: UUID,
    request: TestCaseVerificationCreate,
    _: Annotated[WorkspaceMembership, Depends(require_workspace_contributor)],
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> TestCaseVerificationResponse:
    test_case = await test_case_service.get_test_case(
        session,
        investigation.id,
        test_case_id,
    )
    if test_case is None:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Test case not found",
        )
    return await test_case_service.record_verification(
        session,
        test_case.id,
        current_user.id,
        status=request.status,
        notes=request.notes,
        environment_summary=request.environment_summary,
    )
