import asyncio
import hashlib
import logging
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import KnowledgeChunk, KnowledgeDocument
from app.services.knowledge.chunking import chunk_text
from app.services.knowledge.embeddings import embed_texts
from app.services.knowledge.exceptions import (
    DuplicateKnowledgeDocument,
    KnowledgeError,
    KnowledgePersistenceUnavailable,
    KnowledgeTextTooLarge,
)
from app.services.knowledge.extraction import extract_document_text

logger = logging.getLogger(__name__)


async def ingest_document(
    session: AsyncSession,
    *,
    workspace_id: UUID,
    uploaded_by_user_id: UUID,
    filename: str | None,
    content_type: str | None,
    data: bytes,
) -> KnowledgeDocument:
    safe_name, media_type, extracted_text = await asyncio.to_thread(
        extract_document_text,
        filename,
        content_type,
        data,
    )
    if len(extracted_text) > settings.MAX_KNOWLEDGE_TEXT_CHARACTERS:
        raise KnowledgeTextTooLarge()
    content_hash = hashlib.sha256(extracted_text.encode("utf-8")).hexdigest()

    existing = await session.scalar(
        select(KnowledgeDocument.id).where(
            KnowledgeDocument.workspace_id == workspace_id,
            KnowledgeDocument.content_hash == content_hash,
        )
    )
    if existing is not None:
        raise DuplicateKnowledgeDocument()

    document = KnowledgeDocument(
        workspace_id=workspace_id,
        uploaded_by_user_id=uploaded_by_user_id,
        original_filename=safe_name,
        content_type=media_type,
        file_size=len(data),
        content_hash=content_hash,
        extracted_characters=len(extracted_text),
        status="processing",
    )
    session.add(document)
    try:
        await session.flush()
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        if _is_duplicate_hash(exc):
            raise DuplicateKnowledgeDocument() from None
        raise

    try:
        chunks = await asyncio.to_thread(chunk_text, extracted_text)
        if not chunks or len(chunks) > settings.MAX_KNOWLEDGE_CHUNKS_PER_DOCUMENT:
            raise KnowledgeTextTooLarge()
        vectors = await asyncio.to_thread(
            embed_texts,
            [str(chunk["content"]) for chunk in chunks],
        )
        session.add_all(
            [
                KnowledgeChunk(
                    workspace_id=workspace_id,
                    document_id=document.id,
                    position=position,
                    content=str(chunk["content"]),
                    token_count=int(chunk["token_count"]),
                    chunk_metadata=chunk["metadata"],
                    embedding=vector,
                )
                for position, (chunk, vector) in enumerate(zip(chunks, vectors, strict=True))
            ]
        )
        document.chunk_count = len(chunks)
        document.status = "ready"
        document.failure_code = None
        await session.commit()
        await session.refresh(document)
        return document
    except KnowledgeError as exc:
        await _mark_failed(session, document, exc.code)
        raise
    except IntegrityError:
        await _mark_failed(session, document, "knowledge_persistence_failed")
        raise KnowledgePersistenceUnavailable() from None
    except SQLAlchemyError as exc:
        logger.warning(
            "Knowledge document persistence failed",
            extra={
                "document_id": str(document.id),
                "error_type": type(exc).__name__,
            },
        )
        await _mark_failed(session, document, "knowledge_persistence_failed")
        raise KnowledgePersistenceUnavailable() from None


async def list_documents(
    session: AsyncSession,
    workspace_id: UUID,
    *,
    limit: int,
    offset: int,
) -> list[KnowledgeDocument]:
    result = await session.scalars(
        select(KnowledgeDocument)
        .where(KnowledgeDocument.workspace_id == workspace_id)
        .order_by(
            KnowledgeDocument.created_at.desc(),
            KnowledgeDocument.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def get_document(
    session: AsyncSession,
    workspace_id: UUID,
    document_id: UUID,
) -> KnowledgeDocument | None:
    return await session.scalar(
        select(KnowledgeDocument).where(
            KnowledgeDocument.workspace_id == workspace_id,
            KnowledgeDocument.id == document_id,
        )
    )


async def delete_document(
    session: AsyncSession,
    document: KnowledgeDocument,
) -> None:
    await session.delete(document)
    await session.commit()


def _is_duplicate_hash(error: IntegrityError) -> bool:
    diagnostic = getattr(error.orig, "diag", None)
    return (
        getattr(diagnostic, "constraint_name", None)
        == "uq_knowledge_documents_workspace_hash"
    )


async def _mark_failed(
    session: AsyncSession,
    document: KnowledgeDocument,
    failure_code: str,
) -> None:
    await session.rollback()
    document.status = "failed"
    document.failure_code = failure_code
    await session.commit()
