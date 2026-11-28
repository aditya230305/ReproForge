from contextvars import ContextVar

request_id_context: ContextVar[str | None] = ContextVar(
    "reproforge_request_id",
    default=None,
)


def current_request_id() -> str | None:
    return request_id_context.get()
