from app.services.ai.gemini import GeminiProvider
from app.services.ai.provider import AnalysisProvider


def get_analysis_provider() -> AnalysisProvider:
    return GeminiProvider()
