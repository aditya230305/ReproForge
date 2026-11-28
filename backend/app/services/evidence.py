from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Evidence, Investigation
from app.schemas.evidence import EvidenceCreate, EvidenceUpdate
from app.services.exceptions import DatabaseConflict


async def list_evidence(
    session: AsyncSession,
    investigation_id: UUID,
    *,
    limit: int,
    offset: int,
) -> list[Evidence]:
    result = await session.scalars(
        select(Evidence)
        .where(Evidence.investigation_id == investigation_id)
        .order_by(Evidence.created_at.desc(), Evidence.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def get_evidence(
    session: AsyncSession,
    investigation_id: UUID,
    evidence_id: UUID,
) -> Evidence | None:
    return await session.scalar(
        select(Evidence).where(
            Evidence.id == evidence_id,
            Evidence.investigation_id == investigation_id,
        )
    )


async def create_evidence(
    session: AsyncSession,
    investigation: Investigation,
    request: EvidenceCreate,
) -> Evidence:
    evidence = Evidence(
        investigation_id=investigation.id,
        evidence_type=request.evidence_type.value,
        title=request.title,
        content=request.content,
        source=request.source,
        evidence_metadata=request.metadata,
    )
    session.add(evidence)
    try:
        await session.flush()
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
    await session.refresh(evidence)
    return evidence


async def update_evidence(
    session: AsyncSession,
    evidence: Evidence,
    request: EvidenceUpdate,
) -> Evidence:
    for field, value in request.model_dump(exclude_unset=True).items():
        if field == "metadata":
            field = "evidence_metadata"
        setattr(evidence, field, value)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
    await session.refresh(evidence)
    return evidence


async def delete_evidence(session: AsyncSession, evidence: Evidence) -> None:
    await session.delete(evidence)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
