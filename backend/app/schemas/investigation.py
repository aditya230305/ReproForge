from datetime import datetime
from enum import Enum
from typing import Annotated
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


class InvestigationStatus(str, Enum):
    OPEN = "open"
    INVESTIGATING = "investigating"
    HYPOTHESIZED = "hypothesized"
    RESOLVED = "resolved"
    CLOSED = "closed"


class InvestigationSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


def _validate_unicode_text(value: str | None) -> str | None:
    if value is not None:
        try:
            value.encode("utf-8")
        except UnicodeEncodeError as exc:
            raise ValueError("text fields must contain valid Unicode") from exc
    return value


class InvestigationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: Annotated[str, Field(min_length=1, max_length=300)]
    description: Annotated[str | None, Field(max_length=20_000)] = None
    severity: InvestigationSeverity = InvestigationSeverity.MEDIUM

    @field_validator("title", "description")
    @classmethod
    def validate_unicode_text(cls, value: str | None) -> str | None:
        return _validate_unicode_text(value)


class InvestigationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: Annotated[str | None, Field(min_length=1, max_length=300)] = None
    description: Annotated[str | None, Field(max_length=20_000)] = None
    severity: InvestigationSeverity | None = None
    status: InvestigationStatus | None = None

    @field_validator("title", "description")
    @classmethod
    def validate_unicode_text(cls, value: str | None) -> str | None:
        return _validate_unicode_text(value)

    @model_validator(mode="after")
    def validate_patch(self) -> "InvestigationUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one editable field must be provided")
        for field in ("title", "severity", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class InvestigationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    workspace_id: UUID
    created_by_user_id: UUID
    title: str
    description: str | None
    status: InvestigationStatus
    severity: InvestigationSeverity
    error_category: str | None
    created_at: datetime
    updated_at: datetime
