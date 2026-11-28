from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.investigation import InvestigationResponse


class InvestigationSearchResponse(BaseModel):
    items: list[InvestigationResponse]
    total: int
    limit: int
    offset: int


class WorkspaceAnalyticsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    workspace_id: UUID
    total_investigations: int
    active_investigations: int
    resolved_investigations: int
    critical_investigations: int
    by_status: dict[str, int]
    by_severity: dict[str, int]
    by_error_category: dict[str, int]
