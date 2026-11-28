from typing import Protocol

from app.schemas.analysis import AnalysisContext, AnalysisResult


class AnalysisProvider(Protocol):
    name: str
    model: str

    async def analyze(self, context: AnalysisContext) -> AnalysisResult: ...
