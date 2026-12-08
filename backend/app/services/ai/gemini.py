import asyncio
import json
import logging
from collections.abc import Callable

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.schemas.analysis import AnalysisContext, AnalysisResult
from app.services.ai.exceptions import (
    AnalysisProviderError,
    AnalysisProviderInvalidResponse,
    AnalysisProviderRateLimited,
    AnalysisProviderTimeout,
    AnalysisProviderUnavailable,
)
from app.services.ai.prompts import SYSTEM_PROMPT


_PLACEHOLDER_KEYS = {
    "",
    "your_gemini_api_key_here",
    "your_api_key",
    "replace-with-a-secure-api-key",
}

logger = logging.getLogger(__name__)


def _status_code(error: Exception) -> int | None:
    for attribute in ("code", "status_code"):
        value = getattr(error, attribute, None)
        try:
            return int(value)
        except (TypeError, ValueError):
            continue
    return None


class GeminiProvider:
    name = "gemini"

    def __init__(
        self,
        configuration: Settings = settings,
        client_factory: Callable[..., genai.Client] = genai.Client,
    ) -> None:
        self._settings = configuration
        self._client_factory = client_factory
        self.model = configuration.GEMINI_MODEL
        self.models = tuple(
            dict.fromkeys(
                model.strip()
                for model in (
                    self.model,
                    *configuration.GEMINI_FALLBACK_MODELS.split(","),
                )
                if model.strip()
            )
        )
        self.model_used = self.model

    async def analyze(self, context: AnalysisContext) -> AnalysisResult:
        secret = self._settings.GEMINI_API_KEY
        api_key = secret.get_secret_value().strip() if secret is not None else ""
        if api_key.lower() in _PLACEHOLDER_KEYS:
            raise AnalysisProviderUnavailable(
                "Gemini is not configured. Set GEMINI_API_KEY in the backend "
                "environment and restart the service."
            )

        client: genai.Client | None = None
        async_client = None
        provider_error: AnalysisProviderError | None = None
        cleanup_error: Exception | None = None
        try:
            client = self._client_factory(
                api_key=api_key,
                http_options=types.HttpOptions(
                    timeout=self._settings.GEMINI_TIMEOUT_SECONDS * 1000,
                    retry_options=types.HttpRetryOptions(
                        attempts=2,
                        initial_delay=0.5,
                        max_delay=1.5,
                        http_status_codes=[408, 500, 502, 503, 504],
                    ),
                ),
            )
            async_client = client.aio
            response = None
            for index, model in enumerate(self.models):
                is_primary_model = index == 0
                try:
                    response = await asyncio.wait_for(
                        async_client.models.generate_content(
                            model=model,
                            contents=context.model_dump_json(),
                            config=types.GenerateContentConfig(
                                system_instruction=(
                                    SYSTEM_PROMPT
                                    if is_primary_model
                                    else (
                                        f"{SYSTEM_PROMPT}\n\n"
                                        "OUTPUT JSON SCHEMA (follow exactly):\n"
                                        + json.dumps(
                                            AnalysisResult.model_json_schema(),
                                            separators=(",", ":"),
                                        )
                                    )
                                ),
                                response_mime_type="application/json",
                                response_json_schema=(
                                    AnalysisResult.model_json_schema()
                                    if is_primary_model
                                    else None
                                ),
                                temperature=0.2,
                                max_output_tokens=8192,
                            ),
                        ),
                        timeout=self._settings.GEMINI_TIMEOUT_SECONDS,
                    )
                    self.model_used = model
                    if model != self.model:
                        logger.info(
                            "Gemini fallback model succeeded: primary=%s fallback=%s",
                            self.model,
                            model,
                        )
                    break
                except Exception as exc:
                    status_code = _status_code(exc)
                    logger.warning(
                        "Gemini request failed: model=%s type=%s status_code=%s",
                        model,
                        type(exc).__name__,
                        status_code,
                    )
                    is_retryable_provider_error = status_code == 429 or (
                        status_code is not None and status_code >= 500
                    )
                    can_fallback = (
                        index < len(self.models) - 1 and is_retryable_provider_error
                    )
                    if can_fallback:
                        logger.warning(
                            "Trying Gemini fallback model after provider rejection: model=%s",
                            self.models[index + 1],
                        )
                        continue
                    raise
        except TimeoutError:
            provider_error = AnalysisProviderTimeout()
        except Exception as exc:
            status_code = _status_code(exc)
            if status_code == 429:
                provider_error = AnalysisProviderRateLimited()
            elif "timeout" in type(exc).__name__.lower():
                provider_error = AnalysisProviderTimeout()
            else:
                provider_error = AnalysisProviderUnavailable()
        finally:
            if async_client is not None:
                try:
                    await async_client.aclose()
                except Exception as exc:
                    cleanup_error = exc
            if client is not None:
                try:
                    client.close()
                except Exception as exc:
                    cleanup_error = cleanup_error or exc

        if provider_error is not None:
            raise provider_error from None
        if cleanup_error is not None:
            raise AnalysisProviderUnavailable() from None

        if response is None:
            raise AnalysisProviderUnavailable() from None

        response_text = getattr(response, "text", None)
        if not isinstance(response_text, str) or not response_text.strip():
            raise AnalysisProviderInvalidResponse()
        try:
            return AnalysisResult.model_validate_json(response_text)
        except (ValidationError, ValueError, TypeError):
            raise AnalysisProviderInvalidResponse() from None
