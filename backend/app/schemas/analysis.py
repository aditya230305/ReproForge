from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Confidence = Literal["low", "medium", "high"]
EvidenceId = Annotated[str, Field(min_length=36, max_length=36)]


class AnalysisInputEvidence(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    evidence_type: str
    title: str | None
    content: str | None
    source: str | None
    metadata: dict[str, object]


class AnalysisInputKnowledge(BaseModel):
    model_config = ConfigDict(extra="forbid")

    chunk_id: UUID
    document_id: UUID
    filename: str
    content: str
    similarity: float
    position: int


class AnalysisContext(BaseModel):
    model_config = ConfigDict(extra="forbid")

    investigation: dict[str, str | None]
    evidence: list[AnalysisInputEvidence]
    knowledge: list[AnalysisInputKnowledge] = Field(default_factory=list)


class StrictAnalysisModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ExecutiveSummary(StrictAnalysisModel):
    observed_problem: Annotated[str, Field(min_length=1, max_length=2000)]
    impact: Annotated[str, Field(min_length=1, max_length=2000)]


class ObservedFact(StrictAnalysisModel):
    fact: Annotated[str, Field(min_length=1, max_length=2000)]
    evidence_ids: Annotated[list[EvidenceId], Field(min_length=1, max_length=10)]
    reasoning: Annotated[str, Field(min_length=1, max_length=2000)]


class TechnicalContext(StrictAnalysisModel):
    error_category: Annotated[str | None, Field(max_length=100)] = None
    error_type: Annotated[str | None, Field(max_length=200)] = None
    programming_language: Annotated[str | None, Field(max_length=100)] = None
    framework: Annotated[str | None, Field(max_length=200)] = None
    runtime_environment: Annotated[str | None, Field(max_length=500)] = None
    relevant_dependencies: list[Annotated[str, Field(min_length=1, max_length=200)]] = Field(
        default_factory=list,
        max_length=30,
    )
    error_location: Annotated[str | None, Field(max_length=500)] = None
    triggering_conditions: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(
        default_factory=list,
        max_length=20,
    )
    evidence_ids: list[EvidenceId] = Field(default_factory=list, max_length=10)


class RootCauseHypothesis(StrictAnalysisModel):
    hypothesis_id: Annotated[str, Field(min_length=1, max_length=30)]
    title: Annotated[str, Field(min_length=1, max_length=200)]
    explanation: Annotated[str, Field(min_length=1, max_length=3000)]
    supporting_evidence_ids: Annotated[
        list[EvidenceId],
        Field(min_length=1, max_length=10),
    ]
    contradicting_evidence_ids: list[EvidenceId] = Field(default_factory=list, max_length=10)
    supporting_knowledge_ids: list[EvidenceId] = Field(default_factory=list, max_length=10)
    contradicting_or_missing_evidence: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ]
    confidence: Confidence
    reasoning: Annotated[str, Field(min_length=1, max_length=3000)]


class DebuggingStep(StrictAnalysisModel):
    step: Annotated[str, Field(min_length=1, max_length=2000)]
    expected_to_verify: Annotated[str, Field(min_length=1, max_length=2000)]
    additional_information_needed: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ]
    evidence_ids: list[EvidenceId]


class SuggestedFix(StrictAnalysisModel):
    hypothesis_id: Annotated[str, Field(min_length=1, max_length=30)]
    fix: Annotated[str, Field(min_length=1, max_length=2000)]
    why_it_may_help: Annotated[str, Field(min_length=1, max_length=2000)]
    risks_or_side_effects: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ]
    risk_level: Literal["low", "medium", "high"] = "medium"
    verification_steps: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(
        default_factory=list,
        max_length=20,
    )
    suggested_regression_tests: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=20)


class GeneratedTestCase(StrictAnalysisModel):
    test_id: Annotated[str, Field(min_length=1, max_length=40)]
    title: Annotated[str, Field(min_length=1, max_length=200)]
    language: Literal["python", "javascript", "typescript", "http"]
    purpose: Annotated[str, Field(min_length=1, max_length=1000)]
    preconditions: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(
        default_factory=list,
        max_length=20,
    )
    input_data: Annotated[str, Field(max_length=5000)] = ""
    expected_result: Annotated[str, Field(min_length=1, max_length=2000)]
    test_code: Annotated[str | None, Field(max_length=10000)] = None
    hypothesis_id: Annotated[str | None, Field(max_length=30)] = None
    evidence_ids: list[EvidenceId] = Field(default_factory=list, max_length=10)


class ReproductionGuidance(StrictAnalysisModel):
    preconditions: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    available_inputs: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    steps: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    expected_behavior: Annotated[str, Field(min_length=1, max_length=2000)]
    observed_behavior: Annotated[str, Field(min_length=1, max_length=2000)]
    missing_details: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    environment_requirements: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=20)
    required_dependencies: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=30)
    setup_instructions: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=30)
    input_data: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(
        default_factory=list,
        max_length=20,
    )
    verification_criteria: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=20)


class MissingInformation(StrictAnalysisModel):
    additional_logs: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    relevant_code_sections: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    environment_details: list[Annotated[str, Field(min_length=1, max_length=1000)]]
    versions_and_dependencies: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ]
    other_details: list[Annotated[str, Field(min_length=1, max_length=1000)]]


class OverallAssessment(StrictAnalysisModel):
    confidence: Confidence
    evidence_sufficiency: Literal["insufficient", "partial", "sufficient"]
    limitations: list[Annotated[str, Field(min_length=1, max_length=1000)]]


class KnowledgeReference(StrictAnalysisModel):
    chunk_id: EvidenceId
    relevance: Annotated[str, Field(min_length=1, max_length=1000)]


class AnalysisResult(StrictAnalysisModel):
    executive_summary: ExecutiveSummary
    observed_facts: list[ObservedFact]
    root_cause_hypotheses: list[RootCauseHypothesis]
    debugging_steps: list[DebuggingStep]
    suggested_fixes: list[SuggestedFix]
    reproduction_guidance: ReproductionGuidance
    missing_information: MissingInformation
    overall_assessment: OverallAssessment
    technical_context: TechnicalContext = Field(default_factory=TechnicalContext)
    follow_up_questions: list[
        Annotated[str, Field(min_length=1, max_length=1000)]
    ] = Field(default_factory=list, max_length=20)
    generated_test_cases: list[GeneratedTestCase] = Field(
        default_factory=list,
        max_length=5,
    )
    knowledge_references: list[KnowledgeReference] = Field(
        default_factory=list,
        max_length=10,
    )


class KnowledgeSourceResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    chunk_id: UUID
    document_id: UUID
    filename: str
    excerpt: str
    similarity: float
    position: int


class AnalysisRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    investigation_id: UUID
    status: Literal["running", "completed", "failed"]
    provider: str
    model: str
    evidence_ids: list[str]
    result: AnalysisResult | None
    error_code: str | None
    error_message: str | None
    knowledge_retrieval_status: Literal[
        "not_attempted",
        "no_sources",
        "no_matches",
        "retrieved",
        "unavailable",
    ] = "not_attempted"
    knowledge_sources: list[KnowledgeSourceResponse] = Field(default_factory=list)
    created_at: datetime
