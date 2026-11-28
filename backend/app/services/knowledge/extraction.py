import re
import unicodedata
from io import BytesIO
from pathlib import PurePosixPath

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.core.config import settings
from app.services.knowledge.exceptions import (
    InvalidKnowledgeDocument,
    KnowledgeFileTooLarge,
    KnowledgeTextTooLarge,
)

_SUPPORTED_MIME_TYPES = {
    ".txt": {"text/plain"},
    ".md": {"text/markdown", "text/plain", "text/x-markdown"},
    ".pdf": {"application/pdf"},
}
_CONTROL_CHARACTERS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_EXCESS_NEWLINES = re.compile(r"\n{3,}")


def safe_filename(value: str | None) -> str:
    if not value:
        raise InvalidKnowledgeDocument("A filename is required.")
    normalized = value.replace("\\", "/").split("/")[-1]
    normalized = "".join(
        character
        for character in normalized
        if unicodedata.category(character) != "Cc"
    ).strip()
    if not normalized or normalized in {".", ".."}:
        raise InvalidKnowledgeDocument("The filename is invalid.")
    return normalized[:255]


def validate_upload(
    filename: str | None,
    content_type: str | None,
    data: bytes,
) -> tuple[str, str]:
    safe_name = safe_filename(filename)
    if not data:
        raise InvalidKnowledgeDocument("The uploaded document is empty.")
    if len(data) > settings.MAX_KNOWLEDGE_FILE_BYTES:
        raise KnowledgeFileTooLarge()

    extension = PurePosixPath(safe_name.lower()).suffix
    allowed_types = _SUPPORTED_MIME_TYPES.get(extension)
    media_type = (content_type or "").split(";", 1)[0].strip().lower()
    if not allowed_types or media_type not in allowed_types:
        raise InvalidKnowledgeDocument(
            "Upload a text/plain .txt, Markdown .md, or application/pdf .pdf document."
        )
    return safe_name, media_type


def normalize_text(value: str) -> str:
    value = unicodedata.normalize("NFC", value.replace("\r\n", "\n").replace("\r", "\n"))
    value = _CONTROL_CHARACTERS.sub("", value)
    value = "\n".join(line.rstrip() for line in value.split("\n"))
    return _EXCESS_NEWLINES.sub("\n\n", value).strip()


def extract_document_text(
    filename: str | None,
    content_type: str | None,
    data: bytes,
) -> tuple[str, str, str]:
    safe_name, media_type = validate_upload(filename, content_type, data)
    extension = PurePosixPath(safe_name.lower()).suffix
    try:
        if extension == ".pdf":
            reader = PdfReader(BytesIO(data), strict=True)
            if reader.is_encrypted:
                raise InvalidKnowledgeDocument(
                    "Encrypted PDFs cannot be indexed."
                )
            if len(reader.pages) > settings.MAX_KNOWLEDGE_PDF_PAGES:
                raise InvalidKnowledgeDocument(
                    "The PDF exceeds the configured page limit."
                )
            page_texts = []
            total_characters = 0
            for page in reader.pages:
                page_text = page.extract_text() or ""
                total_characters += len(page_text)
                if total_characters > settings.MAX_KNOWLEDGE_TEXT_CHARACTERS:
                    raise KnowledgeTextTooLarge()
                page_texts.append(page_text)
            extracted = "\n\n".join(page_texts)
        else:
            extracted = data.decode("utf-8-sig")
    except (InvalidKnowledgeDocument, KnowledgeTextTooLarge):
        raise
    except (UnicodeDecodeError, PdfReadError, ValueError, OSError):
        raise InvalidKnowledgeDocument(
            "The uploaded document could not be read as valid text."
        ) from None

    normalized = normalize_text(extracted)
    if not normalized:
        raise InvalidKnowledgeDocument(
            "No extractable text was found in the uploaded document."
        )
    return safe_name, media_type, normalized
