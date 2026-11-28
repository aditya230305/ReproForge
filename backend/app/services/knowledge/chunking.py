import re

from app.core.config import settings

_TOKEN = re.compile(r"\w+|[^\w\s]", re.UNICODE)
_HEADING = re.compile(r"^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$")


def token_count(value: str) -> int:
    return len(_TOKEN.findall(value))


def _overlap_tail(value: str, overlap: int) -> str:
    if overlap <= 0:
        return ""
    matches = list(_TOKEN.finditer(value))
    if not matches:
        return ""
    start = matches[max(0, len(matches) - overlap)].start()
    return value[start:].strip()


def _split_long_paragraph(
    paragraph: str,
    target_tokens: int,
    overlap_tokens: int,
) -> list[str]:
    matches = list(_TOKEN.finditer(paragraph))
    if not matches:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(matches):
        end = min(start + target_tokens, len(matches))
        chunks.append(paragraph[matches[start].start() : matches[end - 1].end()])
        if end == len(matches):
            break
        start = max(start + 1, end - overlap_tokens)
    return chunks


def _paragraphs(text: str) -> list[str]:
    paragraphs: list[str] = []
    current: list[str] = []

    def flush() -> None:
        if current:
            paragraphs.append("\n".join(current).strip())
            current.clear()

    for line in text.splitlines():
        if _HEADING.match(line):
            flush()
            paragraphs.append(line.strip())
        elif line.strip():
            current.append(line.rstrip())
        else:
            flush()
    flush()
    return paragraphs


def chunk_text(
    text: str,
    *,
    target_tokens: int | None = None,
    overlap_tokens: int | None = None,
) -> list[dict[str, object]]:
    target = (
        settings.KNOWLEDGE_CHUNK_TARGET_TOKENS
        if target_tokens is None
        else target_tokens
    )
    overlap = (
        settings.KNOWLEDGE_CHUNK_OVERLAP_TOKENS
        if overlap_tokens is None
        else overlap_tokens
    )
    if target < 1 or overlap < 0 or overlap >= target:
        raise ValueError("Chunk target and overlap configuration is invalid")

    paragraphs = _paragraphs(text)
    chunks: list[dict[str, object]] = []
    current: list[str] = []
    current_heading: str | None = None
    last_text = ""

    def flush() -> None:
        nonlocal current, last_text
        content = "\n\n".join(current).strip()
        if content:
            chunks.append(
                {
                    "content": content,
                    "token_count": token_count(content),
                    "metadata": {"heading": current_heading} if current_heading else {},
                }
            )
            last_text = content
        current = []

    for paragraph in paragraphs:
        heading_match = _HEADING.match(paragraph)
        if heading_match:
            next_heading = heading_match.group(1).strip()
            if current and next_heading != current_heading:
                flush()
            if next_heading != current_heading:
                last_text = ""
            current_heading = next_heading

        paragraph_tokens = token_count(paragraph)
        if paragraph_tokens > target:
            flush()
            windows = _split_long_paragraph(paragraph, target, overlap)
            for index, window in enumerate(windows):
                if index == 0 and last_text:
                    prefix = _overlap_tail(last_text, overlap)
                    if prefix:
                        joined = f"{prefix}\n{window}"
                        if token_count(joined) <= target + overlap:
                            window = joined
                chunks.append(
                    {
                        "content": window,
                        "token_count": token_count(window),
                        "metadata": {"heading": current_heading} if current_heading else {},
                    }
                )
                last_text = window
            continue

        if not current:
            prefix = _overlap_tail(last_text, overlap)
            current = [f"{prefix}\n\n{paragraph}" if prefix else paragraph]
            continue

        combined = "\n\n".join([*current, paragraph])
        if token_count(combined) > target:
            flush()
            prefix = _overlap_tail(last_text, overlap)
            current = [prefix, paragraph] if prefix else [paragraph]
        else:
            current.append(paragraph)

    flush()
    return chunks
