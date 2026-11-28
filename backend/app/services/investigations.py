from datetime import datetime
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Investigation
from app.schemas.investigation import (
    InvestigationCreate,
    InvestigationSeverity,
    InvestigationStatus,
    InvestigationUpdate,
)
from app.services.exceptions import DatabaseConflict


async def get_investigation(
    session: AsyncSession,
    workspace_id: UUID,
    investigation_id: UUID,
) -> Investigation | None:
    return await session.scalar(
        select(Investigation).where(
            Investigation.id == investigation_id,
            Investigation.workspace_id == workspace_id,
        )
    )


async def list_investigations(
    session: AsyncSession,
    workspace_id: UUID,
    *,
    limit: int,
    offset: int,
    status_filter: InvestigationStatus | None = None,
    severity_filter: InvestigationSeverity | None = None,
) -> list[Investigation]:
    statement = select(Investigation).where(
        Investigation.workspace_id == workspace_id
    )
    if status_filter is not None:
        statement = statement.where(Investigation.status == status_filter.value)
    if severity_filter is not None:
        statement = statement.where(Investigation.severity == severity_filter.value)

    result = await session.scalars(
        statement.order_by(
            Investigation.created_at.desc(),
            Investigation.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def search_investigations(
    session: AsyncSession,
    workspace_id: UUID,
    *,
    limit: int,
    offset: int,
    status_filter: InvestigationStatus | None,
    severity_filter: InvestigationSeverity | None,
    search: str | None,
    created_after: datetime | None,
    created_before: datetime | None,
) -> tuple[list[Investigation], int]:
    conditions = [Investigation.workspace_id == workspace_id]
    if status_filter is not None:
        conditions.append(Investigation.status == status_filter.value)
    if severity_filter is not None:
        conditions.append(Investigation.severity == severity_filter.value)
    if search and search.strip():
        term = search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{term}%"
        conditions.append(
            or_(
                Investigation.title.ilike(pattern, escape="\\"),
                Investigation.description.ilike(pattern, escape="\\"),
            )
        )
    if created_after is not None:
        conditions.append(Investigation.created_at >= created_after)
    if created_before is not None:
        conditions.append(Investigation.created_at <= created_before)

    total = await session.scalar(
        select(func.count(Investigation.id)).where(*conditions)
    )
    result = await session.scalars(
        select(Investigation)
        .where(*conditions)
        .order_by(
            Investigation.created_at.desc(),
            Investigation.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(result.all()), int(total or 0)


async def workspace_analytics(
    session: AsyncSession,
    workspace_id: UUID,
) -> dict[str, object]:
    total = int(
        await session.scalar(
            select(func.count(Investigation.id)).where(
                Investigation.workspace_id == workspace_id
            )
        )
        or 0
    )
    status_rows = (
        await session.execute(
            select(Investigation.status, func.count(Investigation.id))
            .where(Investigation.workspace_id == workspace_id)
            .group_by(Investigation.status)
        )
    ).all()
    severity_rows = (
        await session.execute(
            select(Investigation.severity, func.count(Investigation.id))
            .where(Investigation.workspace_id == workspace_id)
            .group_by(Investigation.severity)
        )
    ).all()
    category_rows = (
        await session.execute(
            select(Investigation.error_category, func.count(Investigation.id))
            .where(Investigation.workspace_id == workspace_id)
            .group_by(Investigation.error_category)
        )
    ).all()

    statuses = {
        status.value: 0
        for status in InvestigationStatus
    }
    statuses.update({status: count for status, count in status_rows})
    severities = {
        severity.value: 0
        for severity in InvestigationSeverity
    }
    severities.update({severity: count for severity, count in severity_rows})
    categories: dict[str, int] = {}
    for category, count in category_rows:
        key = category or "Unspecified"
        categories[key] = categories.get(key, 0) + count

    return {
        "workspace_id": workspace_id,
        "total_investigations": total,
        "active_investigations": sum(
            statuses[status]
            for status in ("open", "investigating", "hypothesized")
        ),
        "resolved_investigations": statuses[InvestigationStatus.RESOLVED.value],
        "critical_investigations": severities[InvestigationSeverity.CRITICAL.value],
        "by_status": statuses,
        "by_severity": severities,
        "by_error_category": categories,
    }


async def create_investigation(
    session: AsyncSession,
    workspace_id: UUID,
    created_by_user_id: UUID,
    request: InvestigationCreate,
) -> Investigation:
    investigation = Investigation(
        workspace_id=workspace_id,
        created_by_user_id=created_by_user_id,
        title=request.title,
        description=request.description,
        severity=request.severity.value,
        status=InvestigationStatus.OPEN.value,
    )
    session.add(investigation)
    try:
        await session.flush()
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
    await session.refresh(investigation)
    return investigation


async def update_investigation(
    session: AsyncSession,
    investigation: Investigation,
    request: InvestigationUpdate,
) -> Investigation:
    for field, value in request.model_dump(exclude_unset=True).items():
        if isinstance(value, (InvestigationStatus, InvestigationSeverity)):
            value = value.value
        setattr(investigation, field, value)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
    await session.refresh(investigation)
    return investigation


async def delete_investigation(
    session: AsyncSession,
    investigation: Investigation,
) -> None:
    await session.delete(investigation)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise DatabaseConflict from exc
