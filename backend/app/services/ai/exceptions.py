class AnalysisError(Exception):
    status_code = 502
    code = "analysis_failed"
    public_message = "The investigation could not be analyzed."

    def __init__(self, public_message: str | None = None) -> None:
        self.public_message = public_message or type(self).public_message
        super().__init__(self.public_message)


class AnalysisInputError(AnalysisError):
    status_code = 413
    code = "analysis_input_too_large"
    public_message = "The supplied evidence exceeds the analysis input limits."


class NoUsableEvidence(AnalysisError):
    status_code = 422
    code = "no_usable_evidence"
    public_message = (
        "Add non-empty text or structured metadata to at least one evidence record."
    )


class AnalysisAlreadyRunning(AnalysisError):
    status_code = 409
    code = "analysis_already_running"
    public_message = "An analysis is already running for this investigation."


class AnalysisRateLimitExceeded(AnalysisError):
    status_code = 429
    code = "analysis_rate_limit_exceeded"
    public_message = "The workspace analysis request limit has been reached. Try again later."


class AnalysisProviderError(AnalysisError):
    pass


class AnalysisProviderUnavailable(AnalysisProviderError):
    status_code = 503
    code = "provider_unavailable"
    public_message = "The AI provider is temporarily unavailable. Try again shortly."


class AnalysisProviderRateLimited(AnalysisProviderError):
    status_code = 429
    code = "provider_rate_limited"
    public_message = "The AI provider is rate-limiting requests. Wait briefly and try again."


class AnalysisProviderTimeout(AnalysisProviderError):
    status_code = 504
    code = "provider_timeout"
    public_message = "AI analysis timed out. Try again later."


class AnalysisProviderInvalidResponse(AnalysisProviderError):
    status_code = 502
    code = "invalid_provider_response"
    public_message = (
        "The AI provider returned an invalid analysis response. Try again or check "
        "the configured model."
    )


class AnalysisPersistenceConflict(AnalysisError):
    status_code = 409
    code = "analysis_persistence_conflict"
    public_message = "The analysis could not be saved because its state changed."
