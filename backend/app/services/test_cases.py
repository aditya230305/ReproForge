from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import AnalysisRun, AnalysisTestCase, TestCaseVerification


async def list_test_cases(
    session: AsyncSession,
    investigation_id: UUID,
    *,
    limit: int,
    offset: int,
) -> list[AnalysisTestCase]:
    result = await session.scalars(
        select(AnalysisTestCase)
        .join(AnalysisRun, AnalysisRun.id == AnalysisTestCase.analysis_run_id)
        .where(AnalysisRun.investigation_id == investigation_id)
        .order_by(
            AnalysisTestCase.created_at.desc(),
            AnalysisTestCase.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def get_test_case(
    session: AsyncSession,
    investigation_id: UUID,
    test_case_id: UUID,
) -> AnalysisTestCase | None:
    return await session.scalar(
        select(AnalysisTestCase)
        .join(AnalysisRun, AnalysisRun.id == AnalysisTestCase.analysis_run_id)
        .where(
            AnalysisTestCase.id == test_case_id,
            AnalysisRun.investigation_id == investigation_id,
        )
    )


async def list_verifications(
    session: AsyncSession,
    test_case_id: UUID,
    *,
    limit: int,
    offset: int,
) -> list[TestCaseVerification]:
    result = await session.scalars(
        select(TestCaseVerification)
        .where(TestCaseVerification.test_case_id == test_case_id)
        .order_by(
            TestCaseVerification.created_at.desc(),
            TestCaseVerification.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def record_verification(
    session: AsyncSession,
    test_case_id: UUID,
    verified_by_user_id: UUID,
    *,
    status: str,
    notes: str | None,
    environment_summary: str | None,
) -> TestCaseVerification:
    verification = TestCaseVerification(
        test_case_id=test_case_id,
        verified_by_user_id=verified_by_user_id,
        status=status,
        notes=notes,
        environment_summary=environment_summary,
    )
    session.add(verification)
    await session.flush()
    await session.commit()
    await session.refresh(verification)
    return verification
