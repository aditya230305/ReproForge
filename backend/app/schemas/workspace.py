from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class WorkspaceCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=200)]

    model_config = ConfigDict(str_strip_whitespace=True)


class WorkspaceUpdate(BaseModel):
    name: Annotated[str | None, Field(min_length=1, max_length=200)] = None

    model_config = ConfigDict(str_strip_whitespace=True)

    @model_validator(mode="after")
    def validate_patch(self) -> "WorkspaceUpdate":
        if "name" not in self.model_fields_set or self.name is None:
            raise ValueError("A non-empty workspace name is required")
        return self


class WorkspaceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    owner_id: UUID
    created_at: datetime
    updated_at: datetime


class WorkspaceMemberResponse(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str
    email: EmailStr
    role: str
    created_at: datetime
