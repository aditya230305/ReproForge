import asyncio
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import KnowledgeChunk, KnowledgeDocument
from app.schemas.knowledge import KnowledgeSearchResult
from app.services.knowledge.embeddings import embed_texts


async def search_knowledge(
    session: AsyncSession,
    workspace_id: UUID,
    query: str,
    *,
    top_k: int | None = None,
) -> list[KnowledgeSearchResult]:
    available_chunks = await session.scalar(
        select(func.count(KnowledgeChunk.id))
        .join(
            KnowledgeDocument,
            KnowledgeDocument.id == KnowledgeChunk.document_id,
        )
        .where(
            KnowledgeChunk.workspace_id == workspace_id,
            KnowledgeDocument.status == "ready",
        )
    )
    if not available_chunks:
        return []

    vector = (await asyncio.to_thread(embed_texts, [query]))[0]
    distance = KnowledgeChunk.embedding.cosine_distance(vector)
    similarity = (1.0 - distance).label("similarity")
    statement = (
        select(KnowledgeChunk, KnowledgeDocument.original_filename, similarity)
        .join(
            KnowledgeDocument,
            KnowledgeDocument.id == KnowledgeChunk.document_id,
        )
        .where(
            KnowledgeChunk.workspace_id == workspace_id,
            KnowledgeDocument.status == "ready",
            distance <= 1.0 - settings.KNOWLEDGE_SIMILARITY_THRESHOLD,
        )
        .order_by(distance)
        .limit(top_k or settings.KNOWLEDGE_RETRIEVAL_TOP_K)
    )
    rows = (await session.execute(statement)).all()
    return [
        KnowledgeSearchResult(
            chunk_id=chunk.id,
            document_id=chunk.document_id,
            filename=filename,
            content=chunk.content,
            similarity=max(-1.0, min(1.0, float(score))),
            position=chunk.position,
        )
        for chunk, filename, score in rows
    ]


async def retrieve_for_analysis(
    session: AsyncSession,
    workspace_id: UUID,
    query: str,
) -> tuple[str, list[KnowledgeSearchResult]]:
    ready_documents = await session.scalar(
        select(func.count(KnowledgeDocument.id)).where(
            KnowledgeDocument.workspace_id == workspace_id,
            KnowledgeDocument.status == "ready",
        )
    )
    if not ready_documents:
        return "no_sources", []
    results = await search_knowledge(session, workspace_id, query)
    return ("retrieved" if results else "no_matches"), results
