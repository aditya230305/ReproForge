import logging
import json
from collections.abc import Callable
from typing import Any

import httpx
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


logger = logging.getLogger(__name__)
_GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"


def _groq_json_schema() -> dict[str, Any]:
    """Convert Pydantic's schema to the strict subset supported by Groq."""
    source = AnalysisResult.model_json_schema()
    definitions = source.get("$defs", {})

    def convert(node: dict[str, Any]) -> dict[str, Any]:
        reference = node.get("$ref")
        if reference:
            name = reference.rsplit("/", 1)[-1]
            return convert(definitions[name])

        if "anyOf" in node:
            return {"anyOf": [convert(option) for option in node["anyOf"]]}

        schema: dict[str, Any] = {}
        if "type" in node:
            schema["type"] = node["type"]
        if "enum" in node:
            schema["enum"] = node["enum"]
        if "items" in node:
            schema["items"] = convert(node["items"])
        if schema.get("type") == "object":
            properties = node.get("properties", {})
            schema["properties"] = {
                name: convert(value) for name, value in properties.items()
            }
            schema["required"] = list(properties)
            schema["additionalProperties"] = False
        return schema

    return convert(source)


class GroqProvider:
    name = "groq"

    def __init__(
        self,
        configuration: Settings = settings,
        client_factory: Callable[..., httpx.AsyncClient] = httpx.AsyncClient,
    ) -> None:
        self._settings = configuration
        self._client_factory = client_factory
        self.model = configuration.GROQ_MODEL
        self.model_used = self.model

    async def analyze(self, context: AnalysisContext) -> AnalysisResult:
        secret = self._settings.GROQ_API_KEY
        api_key = secret.get_secret_value().strip() if secret is not None else ""
        if api_key.lower() in {
            "",
            "your_groq_api_key_here",
            "your_api_key",
            "replace-with-a-secure-api-key",
        }:
            raise AnalysisProviderUnavailable(
                "Groq is not configured. Set GROQ_API_KEY in the backend "
                "environment to enable Groq analysis."
            )

        prompt = (
            f"{SYSTEM_PROMPT}\n\n"
            "Return a JSON object that strictly follows this JSON Schema:\n"
            + json.dumps(_groq_json_schema(), separators=(",", ":"))
        )
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": prompt},
                {"role": "user", "content": context.model_dump_json()},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": "reproforge_analysis",
                    "strict": True,
                    "schema": _groq_json_schema(),
                },
            },
            "temperature": 0.2,
            "max_tokens": 8192,
        }

        try:
            async with self._client_factory(
                timeout=self._settings.GROQ_TIMEOUT_SECONDS
            ) as client:
                response = await client.post(
                    _GROQ_CHAT_COMPLETIONS_URL,
                    headers={"Authorization": f"Bearer {api_key}"},
                    json=payload,
                )
        except httpx.TimeoutException:
            raise AnalysisProviderTimeout() from None
        except httpx.HTTPError as exc:
            logger.warning("Groq request failed: type=%s", type(exc).__name__)
            raise AnalysisProviderUnavailable() from None

        if response.status_code == 429:
            raise AnalysisProviderRateLimited()
        if response.status_code >= 500:
            logger.warning("Groq request failed: status_code=%s", response.status_code)
            raise AnalysisProviderUnavailable()
        if response.status_code >= 400:
            logger.warning("Groq rejected request: status_code=%s", response.status_code)
            raise AnalysisProviderUnavailable(
                "Groq rejected the request. Check the backend API key, model, and "
                "provider settings."
            )

        try:
            result_data = response.json()["choices"][0]["message"]["content"]
            result = AnalysisResult.model_validate_json(result_data)
        except (KeyError, IndexError, TypeError, ValidationError, ValueError):
            raise AnalysisProviderInvalidResponse() from None

        return result
