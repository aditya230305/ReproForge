from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

TestCaseStatus = Literal["passed", "failed", "blocked", "not_run"]


class AnalysisTestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    analysis_run_id: UUID
    test_id: str
    title: str
    language: Literal["python", "javascript", "typescript", "http"]
    purpose: str
    preconditions: list[str]
    input_data: str
    expected_result: str
    test_code: str | None
    hypothesis_id: str | None
    evidence_ids: list[str]
    created_at: datetime


class TestCaseVerificationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: TestCaseStatus
    notes: str | None = Field(default=None, max_length=10_000)
    environment_summary: str | None = Field(default=None, max_length=2_000)


class TestCaseVerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    test_case_id: UUID
    verified_by_user_id: UUID | None
    status: TestCaseStatus
    notes: str | None
    environment_summary: str | None
    created_at: datetime


class TestCaseVerificationListResponse(BaseModel):
    items: list[TestCaseVerificationResponse]
    limit: int
    offset: int
