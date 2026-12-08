import logging
import time
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.observability import current_request_id
from app.db.models import AnalysisRun, AnalysisTestCase, Investigation, User
from app.schemas.analysis import (
    AnalysisContext,
    AnalysisInputEvidence,
    AnalysisInputKnowledge,
    AnalysisResult,
)
from app.schemas.knowledge import KnowledgeSearchResult
from app.services.ai.exceptions import (
    AnalysisAlreadyRunning,
    AnalysisError,
    AnalysisInputError,
    AnalysisPersistenceConflict,
    AnalysisProviderError,
    AnalysisProviderInvalidResponse,
    AnalysisRateLimitExceeded,
    NoUsableEvidence,
)
from app.services.ai.provider import AnalysisProvider
from app.services.evidence import list_evidence
from app.services.knowledge.exceptions import KnowledgeError
from app.services.knowledge.retrieval import retrieve_for_analysis

logger = logging.getLogger(__name__)


async def analyze_investigation(
    session: AsyncSession,
    investigation: Investigation,
    provider: AnalysisProvider,
    requested_by_user_id: UUID,
) -> AnalysisRun:
    await _enforce_analysis_rate_limit(session, requested_by_user_id)
    investigation_id = investigation.id
    workspace_id = investigation.workspace_id
    evidence = await list_evidence(
        session,
        investigation.id,
        limit=settings.GEMINI_MAX_EVIDENCE_COUNT + 1,
        offset=0,
    )
    if len(evidence) > settings.GEMINI_MAX_EVIDENCE_COUNT:
        raise AnalysisInputError(
            "This investigation has too many evidence records for one analysis. "
            "Narrow the evidence set and try again."
        )

    usable_evidence = [
        item
        for item in evidence
        if (item.content and item.content.strip()) or item.evidence_metadata
    ]
    if not usable_evidence:
        raise NoUsableEvidence()

    context = AnalysisContext(
        investigation={
            "title": investigation.title,
            "description": investigation.description,
            "status": investigation.status,
            "severity": investigation.severity,
            "error_category": investigation.error_category,
        },
        evidence=[
            AnalysisInputEvidence(
                id=item.id,
                evidence_type=item.evidence_type,
                title=item.title,
                content=item.content,
                source=item.source,
                metadata=item.evidence_metadata,
            )
            for item in usable_evidence
        ],
    )
    retrieval_query = "\n".join(
        [
            investigation.title,
            investigation.description or "",
            *[
                "\n".join(
                    part
                    for part in (item.title, item.content, item.source)
                    if part
                )
                for item in usable_evidence
            ],
        ]
    )[:4000]
    retrieval_status = "no_sources"
    knowledge_results: list[KnowledgeSearchResult] = []
    try:
        retrieval_status, knowledge_results = await retrieve_for_analysis(
            session,
            workspace_id,
            retrieval_query,
        )
    except KnowledgeError as exc:
        retrieval_status = "unavailable"
        _log_retrieval_failure(workspace_id, exc)
    except SQLAlchemyError as exc:
        await session.rollback()
        await _enforce_analysis_rate_limit(session, requested_by_user_id)
        retrieval_status = "unavailable"
        _log_retrieval_failure(workspace_id, exc)

    knowledge_inputs = [
        AnalysisInputKnowledge(
            chunk_id=item.chunk_id,
            document_id=item.document_id,
            filename=item.filename,
            content=item.content,
            similarity=item.similarity,
            position=item.position,
        )
        for item in knowledge_results
    ]
    context.knowledge = knowledge_inputs
    if len(context.model_dump_json().encode("utf-8")) > settings.GEMINI_MAX_INPUT_BYTES:
        raise AnalysisInputError(
            "The investigation evidence and retrieved context exceed the configured "
            "analysis input limit. Shorten the evidence or reduce the retrieval context."
        )

    run = AnalysisRun(
        investigation_id=investigation_id,
        requested_by_user_id=requested_by_user_id,
        provider=provider.name,
        model=provider.model,
        evidence_ids=[str(item.id) for item in usable_evidence],
        knowledge_retrieval_status=retrieval_status,
        knowledge_sources=[
            {
                "chunk_id": str(item.chunk_id),
                "document_id": str(item.document_id),
                "filename": item.filename,
                "excerpt": item.content[:2000],
                "similarity": item.similarity,
                "position": item.position,
            }
            for item in knowledge_results
        ],
    )
    session.add(run)
    try:
        await session.flush()
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        if _is_active_analysis_conflict(exc):
            raise AnalysisAlreadyRunning() from exc
        raise AnalysisPersistenceConflict() from None

    provider_started = time.perf_counter()
    try:
        result = await provider.analyze(context)
        run.model = getattr(provider, "model_used", provider.model)
        if not isinstance(result, AnalysisResult):
            result = AnalysisResult.model_validate(result)
        _validate_analysis_references(
            result,
            run.evidence_ids,
            [str(item.chunk_id) for item in knowledge_results],
        )
    except AnalysisProviderError as exc:
        await _mark_failed(session, run, exc)
        logger.warning(
            "Investigation analysis failed",
            extra={
                "analysis_run_id": str(run.id),
                "request_id": current_request_id(),
                "error_code": exc.code,
                "duration_ms": round((time.perf_counter() - provider_started) * 1000),
            },
        )
        raise
    except (ValueError, TypeError) as exc:
        invalid_response = AnalysisProviderInvalidResponse()
        await _mark_failed(session, run, invalid_response)
        logger.warning(
            "Investigation analysis returned an invalid response",
            extra={
                "analysis_run_id": str(run.id),
                "request_id": current_request_id(),
                "error_code": invalid_response.code,
                "duration_ms": round((time.perf_counter() - provider_started) * 1000),
            },
        )
        raise invalid_response from exc

    if retrieval_status != "retrieved":
        retrieval_limitations = {
            "no_sources": (
                "No processed workspace knowledge documents were available; this "
                "analysis used investigation evidence only."
            ),
            "no_matches": (
                "No workspace knowledge chunks met the similarity threshold; this "
                "analysis used investigation evidence only."
            ),
            "unavailable": (
                "Workspace knowledge retrieval was unavailable; this analysis used "
                "investigation evidence only."
            ),
        }
        result.overall_assessment.limitations.append(
            retrieval_limitations[retrieval_status]
        )

    run.result = result.model_dump(mode="json")
    run.status = "completed"
    run.error_code = None
    run.error_message = None
    for test_case in result.generated_test_cases:
        session.add(
            AnalysisTestCase(
                analysis_run_id=run.id,
                test_id=test_case.test_id,
                title=test_case.title,
                language=test_case.language,
                purpose=test_case.purpose,
                preconditions=test_case.preconditions,
                input_data=test_case.input_data,
                expected_result=test_case.expected_result,
                test_code=test_case.test_code,
                hypothesis_id=test_case.hypothesis_id,
                evidence_ids=test_case.evidence_ids,
            )
        )
    await session.commit()
    await session.refresh(run)
    logger.info(
        "Investigation analysis completed",
        extra={
            "analysis_run_id": str(run.id),
            "request_id": current_request_id(),
            "duration_ms": round((time.perf_counter() - provider_started) * 1000),
            "knowledge_retrieval_status": retrieval_status,
        },
    )
    return run


async def list_analysis_runs(
    session: AsyncSession,
    investigation_id: UUID,
    *,
    limit: int,
    offset: int,
) -> list[AnalysisRun]:
    result = await session.scalars(
        select(AnalysisRun)
        .where(AnalysisRun.investigation_id == investigation_id)
        .order_by(AnalysisRun.created_at.desc(), AnalysisRun.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def _mark_failed(
    session: AsyncSession,
    run: AnalysisRun,
    error: AnalysisError,
) -> None:
    run.status = "failed"
    run.result = None
    run.error_code = error.code
    run.error_message = error.public_message
    await session.commit()


def _validate_analysis_references(
    result: AnalysisResult,
    evidence_ids: list[str],
    knowledge_ids: list[str],
) -> None:
    allowed = {str(UUID(evidence_id)) for evidence_id in evidence_ids}
    references = [
        evidence_id
        for fact in result.observed_facts
        for evidence_id in fact.evidence_ids
    ]
    references.extend(
        evidence_id
        for hypothesis in result.root_cause_hypotheses
        for evidence_id in hypothesis.supporting_evidence_ids
    )
    references.extend(
        evidence_id
        for step in result.debugging_steps
        for evidence_id in step.evidence_ids
    )
    references.extend(result.technical_context.evidence_ids)
    references.extend(
        evidence_id
        for hypothesis in result.root_cause_hypotheses
        for evidence_id in hypothesis.contradicting_evidence_ids
    )
    references.extend(
        evidence_id
        for test_case in result.generated_test_cases
        for evidence_id in test_case.evidence_ids
    )

    try:
        canonical_references = {str(UUID(value)) for value in references}
    except ValueError as exc:
        raise AnalysisProviderInvalidResponse() from exc
    if not canonical_references.issubset(allowed):
        raise AnalysisProviderInvalidResponse()

    allowed_knowledge = {str(UUID(value)) for value in knowledge_ids}
    knowledge_references = [
        reference.chunk_id for reference in result.knowledge_references
    ]
    knowledge_references.extend(
        reference_id
        for hypothesis in result.root_cause_hypotheses
        for reference_id in hypothesis.supporting_knowledge_ids
    )
    try:
        canonical_knowledge = {
            str(UUID(reference_id)) for reference_id in knowledge_references
        }
    except ValueError as exc:
        raise AnalysisProviderInvalidResponse() from exc
    if not canonical_knowledge.issubset(allowed_knowledge):
        raise AnalysisProviderInvalidResponse()

    hypothesis_ids = {
        hypothesis.hypothesis_id for hypothesis in result.root_cause_hypotheses
    }
    if len(hypothesis_ids) != len(result.root_cause_hypotheses):
        raise AnalysisProviderInvalidResponse()
    if any(
        fix.hypothesis_id not in hypothesis_ids
        for fix in result.suggested_fixes
    ):
        raise AnalysisProviderInvalidResponse()
    if any(
        test_case.hypothesis_id is not None
        and test_case.hypothesis_id not in hypothesis_ids
        for test_case in result.generated_test_cases
    ):
        raise AnalysisProviderInvalidResponse()
    test_ids = [test_case.test_id for test_case in result.generated_test_cases]
    if len(test_ids) != len(set(test_ids)):
        raise AnalysisProviderInvalidResponse()


async def _enforce_analysis_rate_limit(
    session: AsyncSession,
    user_id: UUID,
) -> None:
    await session.scalar(select(User.id).where(User.id == user_id).with_for_update())
    cutoff = datetime.now(timezone.utc) - timedelta(hours=1)
    request_count = await session.scalar(
        select(func.count(AnalysisRun.id)).where(
            AnalysisRun.requested_by_user_id == user_id,
            AnalysisRun.created_at >= cutoff,
        )
    )
    if (request_count or 0) >= settings.AI_REQUESTS_PER_HOUR:
        raise AnalysisRateLimitExceeded()


def _log_retrieval_failure(workspace_id: UUID, error: Exception) -> None:
    logger.warning(
        "Knowledge retrieval unavailable",
        extra={
            "workspace_id": str(workspace_id),
            "request_id": current_request_id(),
            "error_type": type(error).__name__,
        },
    )


def _is_active_analysis_conflict(error: IntegrityError) -> bool:
    diagnostic = getattr(error.orig, "diag", None)
    return (
        getattr(diagnostic, "constraint_name", None)
        == "uq_analysis_runs_active_investigation"
    )
