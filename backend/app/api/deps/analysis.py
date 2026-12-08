from app.core.config import settings
from app.services.ai.gemini import GeminiProvider
from app.services.ai.groq import GroqProvider
from app.services.ai.provider import AnalysisProvider


def get_analysis_provider() -> AnalysisProvider:
    if settings.AI_PROVIDER == "groq":
        return GroqProvider()
    if (
        settings.AI_PROVIDER == "auto"
        and settings.GROQ_API_KEY is not None
        and settings.GROQ_API_KEY.get_secret_value().strip()
    ):
        return GroqProvider()
    return GeminiProvider()
