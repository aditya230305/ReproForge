from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from sqlalchemy.dialects import postgresql

from app.services.knowledge import embeddings
from app.services.knowledge.chunking import chunk_text, token_count
from app.services.knowledge.documents import ingest_document
from app.services.knowledge.exceptions import (
    DuplicateKnowledgeDocument,
    EmbeddingUnavailable,
    InvalidKnowledgeDocument,
    KnowledgeTextTooLarge,
)
from app.services.knowledge.extraction import (
    extract_document_text,
    normalize_text,
    safe_filename,
)
from app.services.knowledge.retrieval import search_knowledge
from tests.helpers import fake_session


def test_filename_and_text_normalization_are_safe() -> None:
    assert safe_filename(r"..\private\report.txt") == "report.txt"
    assert normalize_text("line one\r\nline two\x00\n\n\nline three") == (
        "line one\nline two\n\nline three"
    )


def test_upload_requires_supported_extension_and_mime_pair() -> None:
    with pytest.raises(InvalidKnowledgeDocument):
        extract_document_text("report.pdf", "text/plain", b"not a pdf")


def test_pdf_page_limit_is_enforced_before_extracting_text(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class Reader:
        is_encrypted = False
        pages = [object(), object()]

    monkeypatch.setattr(
        "app.services.knowledge.extraction.PdfReader",
        lambda *_args, **_kwargs: Reader(),
    )
    monkeypatch.setattr(
        "app.services.knowledge.extraction.settings.MAX_KNOWLEDGE_PDF_PAGES",
        1,
    )

    with pytest.raises(InvalidKnowledgeDocument):
        extract_document_text("report.pdf", "application/pdf", b"pdf")


def test_pdf_extracted_text_limit_is_checked_per_page(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class Page:
        def extract_text(self) -> str:
            return "x" * 6

    class Reader:
        is_encrypted = False
        pages = [Page(), Page()]

    monkeypatch.setattr(
        "app.services.knowledge.extraction.PdfReader",
        lambda *_args, **_kwargs: Reader(),
    )
    monkeypatch.setattr(
        "app.services.knowledge.extraction.settings.MAX_KNOWLEDGE_PDF_PAGES",
        3,
    )
    monkeypatch.setattr(
        "app.services.knowledge.extraction.settings.MAX_KNOWLEDGE_TEXT_CHARACTERS",
        10,
    )

    with pytest.raises(KnowledgeTextTooLarge):
        extract_document_text("report.pdf", "application/pdf", b"pdf")


def test_chunking_bounds_long_paragraphs_and_preserves_overlap() -> None:
    chunks = chunk_text(
        "one two three four five six seven eight nine ten eleven twelve",
        target_tokens=5,
        overlap_tokens=2,
    )

    assert len(chunks) == 4
    assert all(chunk["token_count"] <= 5 for chunk in chunks)
    assert chunks[0]["content"].endswith("four five")
    assert chunks[1]["content"].startswith("four five six")
    assert all(chunk["token_count"] == token_count(chunk["content"]) for chunk in chunks)


def test_chunking_keeps_heading_metadata_and_rejects_invalid_overlap() -> None:
    chunks = chunk_text(
        "## Setup\nInstall the package.",
        target_tokens=10,
        overlap_tokens=2,
    )

    assert chunks[0]["metadata"] == {"heading": "Setup"}
    with pytest.raises(ValueError):
        chunk_text("text", target_tokens=2, overlap_tokens=2)
    with pytest.raises(ValueError):
        chunk_text("text", target_tokens=0, overlap_tokens=0)


def test_chunk_overlap_does_not_cross_heading_boundaries() -> None:
    chunks = chunk_text(
        "## First\nalpha beta gamma delta\n\n## Second\nomega sigma tau",
        target_tokens=10,
        overlap_tokens=2,
    )

    assert len(chunks) == 2
    assert chunks[1]["metadata"] == {"heading": "Second"}
    assert "alpha" not in chunks[1]["content"]


def test_embedding_output_is_checked_for_dimension_and_finite_values(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class Vectors(list):
        def tolist(self):
            return list(self)

    class Model:
        def __init__(self, vector):
            self.vector = vector

        def encode(self, texts, **_kwargs):
            return Vectors([self.vector for _ in texts])

    monkeypatch.setattr(
        "app.services.knowledge.embeddings._get_model",
        lambda: Model([1.0] * 384),
    )
    assert len(embeddings.embed_texts(["query"])[0]) == 384

    monkeypatch.setattr(
        "app.services.knowledge.embeddings._get_model",
        lambda: Model([float("nan")] * 384),
    )
    with pytest.raises(EmbeddingUnavailable):
        embeddings.embed_texts(["query"])


@pytest.mark.asyncio
async def test_duplicate_document_is_rejected_within_the_workspace() -> None:
    session, added = fake_session(scalar_result=uuid4())

    with pytest.raises(DuplicateKnowledgeDocument):
        await ingest_document(
            session,
            workspace_id=uuid4(),
            uploaded_by_user_id=uuid4(),
            filename="report.txt",
            content_type="text/plain",
            data=b"duplicate text",
        )

    assert not added
    session.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_search_query_is_scoped_to_workspace(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    workspace_id = uuid4()
    session = AsyncMock()
    session.scalar = AsyncMock(return_value=1)
    session.execute = AsyncMock(return_value=SimpleNamespace(all=lambda: []))
    monkeypatch.setattr(
        "app.services.knowledge.retrieval.embed_texts",
        lambda _texts: [[1.0] * 384],
    )

    results = await search_knowledge(session, workspace_id, "missing dependency")

    statement = session.execute.await_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())
    assert results == []
    assert "knowledge_chunks.workspace_id" in str(compiled)
    assert workspace_id in compiled.params.values()
