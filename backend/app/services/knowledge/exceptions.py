class KnowledgeError(Exception):
    status_code = 500
    code = "knowledge_operation_failed"
    public_message = "The knowledge operation could not be completed."

    def __init__(self, public_message: str | None = None) -> None:
        self.public_message = public_message or type(self).public_message
        super().__init__(self.public_message)


class InvalidKnowledgeDocument(KnowledgeError):
    status_code = 422
    code = "invalid_knowledge_document"
    public_message = "The uploaded document is not a supported, readable text file."


class DuplicateKnowledgeDocument(KnowledgeError):
    status_code = 409
    code = "duplicate_knowledge_document"
    public_message = "This document already exists in the selected workspace."


class KnowledgeFileTooLarge(KnowledgeError):
    status_code = 413
    code = "knowledge_file_too_large"
    public_message = "The uploaded document exceeds the configured size limit."


class KnowledgeTextTooLarge(KnowledgeError):
    status_code = 413
    code = "knowledge_text_too_large"
    public_message = "The extracted document text exceeds the configured limit."


class EmbeddingUnavailable(KnowledgeError):
    status_code = 503
    code = "embedding_model_unavailable"
    public_message = "The embedding model is unavailable. Try again later."


class KnowledgeRetrievalUnavailable(KnowledgeError):
    status_code = 503
    code = "knowledge_retrieval_unavailable"
    public_message = "Knowledge retrieval is temporarily unavailable."


class KnowledgePersistenceUnavailable(KnowledgeError):
    status_code = 503
    code = "knowledge_persistence_unavailable"
    public_message = "The document could not be indexed right now. Try again later."
