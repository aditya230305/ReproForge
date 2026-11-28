import json
from datetime import datetime
from enum import Enum
from typing import Annotated, Any
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

MAX_EVIDENCE_CONTENT_BYTES = 1_000_000
MAX_EVIDENCE_METADATA_BYTES = 65_536


class EvidenceType(str, Enum):
    STACK_TRACE = "stack_trace"
    LOG = "log"
    CODE_SNIPPET = "code_snippet"
    API_REQUEST = "api_request"
    API_RESPONSE = "api_response"
    DOCUMENTATION = "documentation"
    ERROR_MESSAGE = "error_message"
    OTHER = "other"


def _validate_metadata_size(
    value: dict[str, Any] | None,
) -> dict[str, Any] | None:
    if value is None:
        return None
    try:
        serialized = json.dumps(
            value,
            ensure_ascii=False,
            allow_nan=False,
            separators=(",", ":"),
        )
    except (TypeError, ValueError) as exc:
        raise ValueError("metadata must contain JSON-compatible values") from exc
    try:
        serialized_bytes = serialized.encode("utf-8")
    except UnicodeEncodeError as exc:
        raise ValueError("metadata must contain valid Unicode text") from exc
    if len(serialized_bytes) > MAX_EVIDENCE_METADATA_BYTES:
        raise ValueError(
            f"metadata must not exceed {MAX_EVIDENCE_METADATA_BYTES} UTF-8 bytes"
        )
    return value


class EvidenceTextFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str | None, Field(max_length=200)] = None
    content: Annotated[
        str | None,
        Field(max_length=MAX_EVIDENCE_CONTENT_BYTES),
    ] = None
    source: Annotated[str | None, Field(max_length=2000)] = None

    @field_validator("title", "source", mode="before")
    @classmethod
    def strip_optional_labels(cls, value: object) -> object:
        if isinstance(value, str):
            value = value.strip()
            try:
                value.encode("utf-8")
            except UnicodeEncodeError as exc:
                raise ValueError("text fields must contain valid Unicode") from exc
        return value

    @field_validator("content")
    @classmethod
    def validate_content_bytes(cls, value: str | None) -> str | None:
        if value is not None:
            try:
                content_bytes = value.encode("utf-8")
            except UnicodeEncodeError as exc:
                raise ValueError("content must contain valid Unicode text") from exc
            if len(content_bytes) > MAX_EVIDENCE_CONTENT_BYTES:
                raise ValueError(
                    f"content must not exceed {MAX_EVIDENCE_CONTENT_BYTES} UTF-8 bytes"
                )
        return value


class EvidenceCreate(EvidenceTextFields):
    evidence_type: EvidenceType
    metadata: dict[str, Any] = Field(default_factory=dict)

    _metadata_size = field_validator("metadata")(_validate_metadata_size)


class EvidenceUpdate(EvidenceTextFields):
    metadata: dict[str, Any] | None = None

    _metadata_size = field_validator("metadata")(_validate_metadata_size)

    @model_validator(mode="after")
    def validate_patch(self) -> "EvidenceUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one editable field must be provided")
        if "metadata" in self.model_fields_set and self.metadata is None:
            raise ValueError("metadata cannot be null")
        return self


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    investigation_id: UUID
    evidence_type: EvidenceType
    title: str | None
    content: str | None
    source: str | None
    metadata: dict[str, Any] = Field(validation_alias="evidence_metadata")
    created_at: datetime
    updated_at: datetime
