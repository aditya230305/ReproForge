from collections.abc import AsyncIterator, Callable
from datetime import datetime, timezone
from typing import Any
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    Evidence,
    Investigation,
    User,
    Workspace,
    WorkspaceMembership,
)
from app.schemas.analysis import (
    AnalysisResult,
    DebuggingStep,
    ExecutiveSummary,
    MissingInformation,
    ObservedFact,
    OverallAssessment,
    ReproductionGuidance,
    RootCauseHypothesis,
    SuggestedFix,
)


def fake_session(scalar_result: object = None) -> tuple[AsyncSession, list[Any]]:
    session = AsyncMock(spec=AsyncSession)
    added: list[Any] = []
    session.scalar = AsyncMock(return_value=scalar_result)
    session.begin = MagicMock(return_value=TransactionContext(session))
    session.add.side_effect = added.append

    async def flush() -> None:
        assign_generated_values(added)

    session.flush.side_effect = flush
    return session, added


class TransactionContext:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def __aenter__(self) -> "TransactionContext":
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: object | None,
    ) -> bool:
        if exc_type is None:
            await self.session.commit()
        else:
            await self.session.rollback()
        return False


def assign_generated_values(objects: list[object]) -> None:
    for obj in objects:
        if getattr(obj, "id", None) is None:
            setattr(obj, "id", uuid4())
        now = datetime.now(timezone.utc)
        if hasattr(obj, "created_at") and getattr(obj, "created_at") is None:
            setattr(obj, "created_at", now)
        if hasattr(obj, "updated_at") and getattr(obj, "updated_at") is None:
            setattr(obj, "updated_at", now)
        if isinstance(obj, User) and obj.is_active is None:
            obj.is_active = True


def make_user(name: str = "Ada Lovelace") -> User:
    now = datetime.now(timezone.utc)
    return User(
        id=uuid4(),
        email=f"{name.split()[0].lower()}@example.com",
        hashed_password="not-used",
        full_name=name,
        is_active=True,
        created_at=now,
        updated_at=now,
    )


def make_workspace(owner: User, name: str = "Engineering") -> Workspace:
    now = datetime.now(timezone.utc)
    return Workspace(
        id=uuid4(),
        name=name,
        owner_id=owner.id,
        created_at=now,
        updated_at=now,
    )


def make_membership(
    user: User,
    workspace: Workspace,
    role: str = "owner",
) -> WorkspaceMembership:
    return WorkspaceMembership(
        id=uuid4(),
        user_id=user.id,
        workspace_id=workspace.id,
        role=role,
        created_at=datetime.now(timezone.utc),
        user=user,
        workspace=workspace,
    )


def make_investigation(
    workspace: Workspace,
    created_by: User,
    *,
    title: str = "Compiler crash",
    status: str = "open",
    severity: str = "medium",
    description: str | None = None,
) -> Investigation:
    now = datetime.now(timezone.utc)
    return Investigation(
        id=uuid4(),
        workspace_id=workspace.id,
        created_by_user_id=created_by.id,
        title=title,
        description=description,
        status=status,
        severity=severity,
        created_at=now,
        updated_at=now,
    )


def make_evidence(
    investigation: Investigation,
    *,
    evidence_type: str = "log",
    title: str | None = "Application log",
    content: str | None = "startup failed",
    source: str | None = "service log",
    metadata: dict[str, object] | None = None,
) -> Evidence:
    now = datetime.now(timezone.utc)
    return Evidence(
        id=uuid4(),
        investigation_id=investigation.id,
        evidence_type=evidence_type,
        title=title,
        content=content,
        source=source,
        evidence_metadata=metadata or {},
        created_at=now,
        updated_at=now,
    )


def make_analysis_result(evidence_id: str | None = None) -> AnalysisResult:
    reference = evidence_id or str(uuid4())
    return AnalysisResult(
        executive_summary=ExecutiveSummary(
            observed_problem="The supplied log reports a startup failure.",
            impact="The service startup impact is unknown from the supplied evidence.",
        ),
        observed_facts=[
            ObservedFact(
                fact="The log contains the text 'startup failed'.",
                evidence_ids=[reference],
                reasoning="This text appears directly in the supplied evidence.",
            )
        ],
        root_cause_hypotheses=[
            RootCauseHypothesis(
                hypothesis_id="H1",
                title="Startup dependency may be unavailable",
                explanation="A startup dependency failure is one possible explanation.",
                supporting_evidence_ids=[reference],
                contradicting_or_missing_evidence=[
                    "No dependency connection details were supplied."
                ],
                confidence="low",
                reasoning="The single log message does not establish a confirmed cause.",
            )
        ],
        debugging_steps=[
            DebuggingStep(
                step="Inspect the service startup log around the failure.",
                expected_to_verify="Whether a more specific error precedes the message.",
                additional_information_needed=["The surrounding startup log lines."],
                evidence_ids=[reference],
            )
        ],
        suggested_fixes=[
            SuggestedFix(
                hypothesis_id="H1",
                fix="Verify the configured startup dependency is reachable.",
                why_it_may_help="This checks the unconfirmed dependency hypothesis.",
                risks_or_side_effects=["Changing dependency configuration may affect startup."],
            )
        ],
        reproduction_guidance=ReproductionGuidance(
            preconditions=["Unknown based on the supplied evidence."],
            available_inputs=["The supplied startup log."],
            steps=["Reproduction steps are unknown based on the supplied evidence."],
            expected_behavior="Expected behavior is unknown from the supplied evidence.",
            observed_behavior="The log reports 'startup failed'.",
            missing_details=["The command, environment, and dependency state are missing."],
        ),
        missing_information=MissingInformation(
            additional_logs=["Logs immediately before the failure."],
            relevant_code_sections=["Startup and dependency initialization code."],
            environment_details=["Deployment environment details."],
            versions_and_dependencies=["Runtime and dependency versions."],
            other_details=[],
        ),
        overall_assessment=OverallAssessment(
            confidence="low",
            evidence_sufficiency="insufficient",
            limitations=["Only one short log message was supplied."],
        ),
    )


def override_database(
    session: AsyncSession,
) -> Callable[[], AsyncIterator[AsyncSession]]:
    async def override_session() -> AsyncIterator[AsyncSession]:
        yield session

    return override_session
