import math
import threading
from typing import Any

from app.core.config import settings
from app.services.knowledge.exceptions import EmbeddingUnavailable

_model: Any | None = None
_model_lock = threading.Lock()
_encode_lock = threading.Lock()


def is_embedding_model_loaded() -> bool:
    return _model is not None


def reset_embedding_model_for_tests() -> None:
    global _model
    with _model_lock:
        _model = None


def _get_model() -> Any:
    global _model
    if _model is not None:
        return _model
    with _model_lock:
        if _model is None:
            try:
                from sentence_transformers import SentenceTransformer

                _model = SentenceTransformer(
                    settings.EMBEDDING_MODEL,
                    trust_remote_code=False,
                )
            except Exception:
                raise EmbeddingUnavailable() from None
    return _model


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    model = _get_model()
    try:
        with _encode_lock:
            vectors = model.encode(
                texts,
                batch_size=settings.KNOWLEDGE_EMBEDDING_BATCH_SIZE,
                convert_to_numpy=True,
                normalize_embeddings=True,
                show_progress_bar=False,
            )
        rows = vectors.tolist()
    except EmbeddingUnavailable:
        raise
    except Exception:
        raise EmbeddingUnavailable() from None

    if len(rows) != len(texts):
        raise EmbeddingUnavailable("The embedding model returned an invalid batch.")
    validated: list[list[float]] = []
    for row in rows:
        try:
            vector = [float(value) for value in row]
        except (TypeError, ValueError):
            raise EmbeddingUnavailable("The embedding model returned invalid values.") from None
        if len(vector) != settings.VECTOR_DIMENSION or not all(
            math.isfinite(value) for value in vector
        ):
            raise EmbeddingUnavailable("The embedding model returned an invalid dimension.")
        if not any(value != 0 for value in vector):
            raise EmbeddingUnavailable("The embedding model returned a zero vector.")
        validated.append(vector)
    return validated
