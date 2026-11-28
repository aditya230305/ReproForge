-- Enable pgvector extension for AI embeddings and similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Enable UUID extension for primary keys if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Log verification
DO $$
BEGIN
    RAISE NOTICE 'ReproForge PostgreSQL extensions initialized: vector, uuid-ossp';
END $$;
