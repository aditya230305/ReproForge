from app.services.ai.groq import GroqProvider
from app.services.ai.provider import AnalysisProvider


def get_analysis_provider() -> AnalysisProvider:
    return GroqProvider()
