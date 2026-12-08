# ReproForge ⚡

> **Workspace-Based Software Investigation Platform**
> Organize investigation records and their supporting text evidence in a secure workspace.

---

## 🚀 Overview

ReproForge is a developer-focused investigation workspace for software engineers and site reliability teams.

The frontend connects to backend authentication, workspace management, investigations, text evidence, evidence-grounded Gemini analysis, and workspace-scoped knowledge retrieval.

---

## 🛠️ Architecture & Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Language**: JavaScript / React (`.jsx` / `.js`), with a typed API client
- **Styling**: Tailwind CSS (Tailwind v4 dark developer theme)
- **Icons**: Lucide React
- **Session boundary**: Same-origin Next.js route handlers store the backend JWT in an HttpOnly cookie and proxy authenticated requests.

### Backend
- **Framework**: Python 3.11+, FastAPI, Pydantic v2
- **Database ORM**: SQLAlchemy 2 async sessions and Alembic migrations
- **Database**: PostgreSQL 16 with pgvector extension support
- **Authentication**: bcrypt password hashes and signed JWT access tokens
- **AI analysis**: Google Gen AI SDK with Gemini structured output

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Deployment**: Vercel (Frontend), Render (Backend), and Neon (PostgreSQL)

---

## 📂 Repository Structure

```
ReproForge/
├── docker-compose.yml          # PostgreSQL pgvector + Backend + Frontend
├── .env.example                # Full environment template
├── .gitignore                  # Git ignore rules
├── README.md                   # Project documentation
│
├── frontend/                   # Next.js App Router Frontend (.jsx / .js)
│   ├── package.json
│   ├── next.config.mjs
│   ├── jsconfig.json
│   └── src/
│       ├── app/
│       │   ├── page.jsx                # Page 1: Landing Page
│       │   ├── layout.jsx              # Root Layout (Dark Developer Theme)
│       │   ├── globals.css             # Tailwind v4 styles
│       │   ├── api/                    # Same-origin session and backend proxy routes
│       │   ├── login/page.jsx          # Login
│       │   ├── register/page.jsx       # Registration
│       │   ├── dashboard/page.jsx      # Workspace investigation overview
│       │   ├── investigations/
│       │   │   ├── page.jsx            # All Investigations Directory
│       │   │   ├── new/page.jsx        # New investigation form
│       │   │   └── [id]/page.jsx       # Investigation details and evidence
│       │   ├── knowledge/page.jsx      # Workspace document upload and search
│       │   ├── analytics/page.jsx      # Counts derived from fetched records
│       │   └── settings/page.jsx       # Profile and workspace settings
│       ├── components/
│       │   ├── auth/                   # Session context and auth UI
│       │   ├── investigations/         # Evidence management UI
│       │   ├── layout/
│       │   │   ├── AppShell.jsx        # Protected authenticated app shell
│       │   │   ├── Sidebar.jsx         # Persistent Collapsible Navigation Sidebar
│       │   │   └── TopNav.jsx          # Workspace selection and session actions
│       │   └── dashboard/
│       │       ├── RecentInvestigationsTable.jsx
│       └── lib/
│           ├── api/                    # Typed API client and evidence validation
│           └── mockData.js             # Legacy demo data, unused by connected flows
│
└── backend/                    # FastAPI Core
    ├── Dockerfile
    ├── alembic.ini
    ├── alembic/                # Migration environment and revisions
    ├── requirements.txt
    └── app/
        ├── main.py              # FastAPI entrypoint
        ├── core/config.py       # Pydantic Settings
        ├── api/routes/          # Auth, workspace, investigation, evidence, knowledge, and health APIs
        └── db/                  # Async sessions and core SQLAlchemy models
```

---

## 🏃 Getting Started (Local Development)

### 1. Prerequisites
- Node.js 20+
- Python 3.11+
- PostgreSQL 16 with the pgvector extension available
- Docker & Docker Compose (optional)

Create a local environment file from the template and replace the development placeholders as appropriate:

```bash
cp .env.example .env
```

Do not commit `.env` or put production credentials in `.env.example`. The checked-in sample credentials are for local development only. Production requires an explicit database configuration and a non-placeholder `JWT_SECRET_KEY` of at least 32 characters.

Backend settings load the root `.env` first and `backend/.env` second; a local `backend/.env`, if present, overrides matching root values.

Knowledge indexing requires the `pypdf` and `sentence-transformers` dependencies in `backend/requirements.txt`. The embedding model is loaded lazily; its first use may download model weights. Deployments should provision the configured model and confirm model licensing and availability.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Visit [http://localhost:3000](http://localhost:3000) to view the application. The Next.js server forwards API traffic to `BACKEND_API_URL`, which defaults to `http://localhost:8000/api/v1`. Set `BACKEND_API_URL` in `frontend/.env.local` if the backend runs at a different address.

Run frontend checks with:

```bash
npm test
npm run lint
npm run build
```

### 3. Backend Setup
```bash
python3.11 -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt
cd backend
alembic upgrade head
uvicorn app.main:app --reload --host "${HOST:-127.0.0.1}" --port "${PORT:-8000}"
```
The database must be running and reachable before applying migrations. The migration creates the core user, workspace, membership, investigation, and evidence tables, and enables pgvector. Evidence content is stored as text or an object-storage key; uploaded binary files are not stored in PostgreSQL.

Open [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs) for the interactive OpenAPI documentation. Liveness is available at `/health` and `/api/v1/health`; readiness (which runs `SELECT 1` against PostgreSQL) is available at `/ready` and `/api/v1/ready`. AI configuration/model status is available at `/health/ai` and `/api/v1/health/ai`; this endpoint does not expose secrets or make a provider request. Responses include a generated `X-Request-ID` header for support and log correlation. The previous `/api/v1/health/ready` path remains as a compatibility alias.

### Database and migrations

- The FastAPI application uses an async SQLAlchemy engine with `asyncpg`. Alembic uses a separate synchronous `psycopg2` URL; when `SYNC_DATABASE_URL` is omitted, it is derived from `DATABASE_URL`.
- Local development defaults to PostgreSQL at `localhost:5432`. Set `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` to derive a URL, or provide `DATABASE_URL` directly.
- Run `alembic upgrade head` from `backend/` to apply migrations. `alembic downgrade -1` is available for intentional development rollback; production rollback should follow a reviewed recovery plan.
- `docker/init-db.sql` enables pgvector and `uuid-ossp` only when PostgreSQL initializes a new data directory. Existing data volumes are not recreated or changed by this step. The migration also ensures pgvector is enabled; it does not remove extensions on downgrade.

### Authentication and workspace APIs

All endpoints below are versioned under `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/auth/register` | Register a user and create their personal workspace |
| `POST` | `/auth/login` | Verify credentials and return a signed access token |
| `GET` | `/auth/me` | Return the authenticated user's safe profile |
| `POST` | `/auth/logout` | Tell the client to discard its token |
| `POST` | `/workspaces` | Create a workspace and owner membership |
| `GET` | `/workspaces` | List workspaces the caller belongs to |
| `GET` | `/workspaces/{workspace_id}` | Get a workspace as a member |
| `PATCH` | `/workspaces/{workspace_id}` | Rename a workspace as its owner or an admin |
| `GET` | `/workspaces/{workspace_id}/members` | List members as a workspace member |

Registration accepts a valid email address, a full name, and a password of at least 12 characters. Passwords are hashed with bcrypt (cost 12); bcrypt's 72-byte input limit is enforced. Email addresses are normalized before storage. Authentication failures use the same response for unknown users and incorrect passwords.

Login returns an `access_token`, `token_type`, and `expires_in` value. The default access-token lifetime is 30 minutes and can be changed with `ACCESS_TOKEN_EXPIRE_MINUTES`. Send the token on protected requests:

```http
Authorization: Bearer <access_token>
```

Only active users with valid, unexpired tokens are authenticated. Workspace queries are scoped to the caller's membership; non-member access returns `404`. Members can view workspace details and member lists, while only the owner or an admin can rename a workspace. The backend validates these roles regardless of client-side behavior.

The browser signs in through a same-origin Next.js session route. The JWT is held in an `HttpOnly`, `SameSite=Lax` cookie (also `Secure` in production); browser JavaScript does not receive or store the token. Authenticated workspace API requests pass through a server-side allowlisted proxy. For Docker Compose, the proxy uses `http://backend:8000/api/v1`; local development defaults to `http://localhost:8000/api/v1`.

Access tokens are stateless. Signing out clears the browser cookie but does not revoke the JWT server-side; a copied token remains usable until expiration. Server-side revocation, refresh tokens, and authentication rate limiting are not implemented; add rate limiting before exposing the API publicly.

The frontend provides `/register` and `/login`. Registration creates the personal workspace but does not automatically log the user in. The authenticated app provides workspace selection/creation, workspace rename for owner/admin members, server-paginated investigation search, investigation create/update/delete, text evidence create/update/delete, evidence-grounded analysis with run history, generated test-case suggestions, manual verification history, and workspace knowledge upload/search. Dashboard and analytics aggregates are computed by PostgreSQL across the complete active workspace. Notifications and generated patches are unavailable.

Example registration, login, and authenticated workspace listing:

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"full_name":"Example User","email":"user@example.com","password":"correct-horse-battery-staple"}'

curl -X POST http://localhost:8000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"correct-horse-battery-staple"}'

curl http://localhost:8000/api/v1/workspaces \
  -H 'Authorization: Bearer <access_token>'
```

### Investigation and evidence APIs

All endpoints require a bearer access token and are scoped to a workspace the caller belongs to. Viewers may list and retrieve investigations and evidence. Owners, admins, and members may create and update them; deletion is restricted to owners and admins. Deleting an investigation cascades to its evidence records.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/workspaces/{workspace_id}/investigations` | Create an investigation |
| `GET` | `/workspaces/{workspace_id}/investigations` | List investigations; supports `limit` (1-100), `offset` (0+), `status`, and `severity` filters |
| `GET` | `/workspaces/{workspace_id}/investigations/search` | Server-side search and filters with exact match count; supports `limit`, `offset`, `status`, `severity`, `search`, `created_after`, and `created_before` |
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}` | Retrieve an investigation |
| `PATCH` | `/workspaces/{workspace_id}/investigations/{investigation_id}` | Partially update title, description, severity, or status |
| `DELETE` | `/workspaces/{workspace_id}/investigations/{investigation_id}` | Delete an investigation and its evidence (owner/admin only) |
| `POST` | `/workspaces/{workspace_id}/investigations/{investigation_id}/evidence` | Add text evidence |
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}/evidence` | List evidence; supports `limit` and `offset` |
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}` | Retrieve evidence |
| `PATCH` | `/workspaces/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}` | Partially update title, content, source, or metadata |
| `DELETE` | `/workspaces/{workspace_id}/investigations/{investigation_id}/evidence/{evidence_id}` | Delete evidence (owner/admin only) |

Investigation statuses are `open`, `investigating`, `hypothesized`, `resolved`, and `closed`. Severities are `low`, `medium`, `high`, and `critical`; new investigations start as `open` with `medium` severity by default.

Evidence types are `stack_trace`, `log`, `code_snippet`, `api_request`, `api_response`, `documentation`, `error_message`, and `other`. Evidence content is optional text limited to 1,000,000 UTF-8 bytes per record; structured JSON metadata is limited to 65,536 UTF-8 bytes. `title` and `source` are optional. Binary uploads are not supported. The database retains a nullable storage reference for future object-storage integration, but these APIs do not accept or return it.

Create an investigation:

```http
POST /api/v1/workspaces/{workspace_id}/investigations
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "Compiler crashes during startup",
  "description": "Reproduces after upgrading the runtime.",
  "severity": "high"
}
```

Attach evidence:

```http
POST /api/v1/workspaces/{workspace_id}/investigations/{investigation_id}/evidence
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "evidence_type": "stack_trace",
  "title": "Worker startup trace",
  "content": "Traceback (most recent call last): ...",
  "source": "worker process",
  "metadata": {
    "runtime": "python",
    "environment": "staging"
  }
}
```

Inaccessible workspaces and records outside the requested workspace or investigation return `404` to avoid disclosing their existence. Invalid fields and pagination bounds return `422`; insufficient workspace roles return `403`. Interactive Swagger documentation is available at `/api/v1/docs`.

The investigation directory searches title and description across the full workspace dataset (not only the current page), then returns `items`, `total`, `limit`, and `offset`. Search and all filters are workspace-scoped in the backend. The dashboard and `/workspaces/{workspace_id}/analytics/summary` use database aggregates for total, active, resolved, status, severity, and error-category counts; they do not infer workspace-wide totals from a truncated page.

### Evidence-grounded AI analysis

Configure `GROQ_API_KEY` or `GEMINI_API_KEY` in the backend environment. Keys are used only by the backend and must never be exposed to browser code. `AI_PROVIDER=auto` (the default) selects Groq when `GROQ_API_KEY` is set, otherwise Gemini. Set `AI_PROVIDER=groq` or `AI_PROVIDER=gemini` to pin a provider. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`; `GEMINI_MODEL` defaults to `gemini-3.8-flash`, with `GEMINI_FALLBACK_MODELS` used for Gemini rate limits and server errors. Both providers validate analysis output against the same Pydantic schema. Analysis requests have configurable timeouts and evidence-count/input-size limits.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/workspaces/{workspace_id}/investigations/{investigation_id}/analyze` | Analyze the investigation using its evidence and relevant workspace knowledge |
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}/analyses` | List persisted analysis runs, newest first; supports `limit` and `offset` |

Both endpoints require an authenticated workspace member with permission to contribute. The analysis is constrained to the requested investigation and its evidence. Structured results include an executive summary, evidence-cited facts, hypotheses, debugging steps, potential fixes, reproduction guidance, missing information, and an overall assessment. Evidence citations use the evidence record IDs shown in the investigation page. The API validates the response structure and referenced evidence IDs before storing a completed result. Failed provider attempts are retained in run history with a safe error code; requests rejected before a provider attempt (for example, because there is no usable evidence or an input limit is exceeded) do not create a run.

Analysis history is persistent and deleting an investigation deletes its analysis runs. A partial database index allows at most one active run per investigation; user-level provider attempts are limited by `AI_REQUESTS_PER_HOUR`. Prompts contain the investigation context, selected text evidence, and (when available) relevant workspace knowledge chunks, which are sent to the configured Gemini provider; do not include secrets or sensitive personal data in evidence or knowledge documents. Provider availability, quota, network access, and model output are external dependencies. Analysis is advisory and must be reviewed by an engineer. Suggested test cases are informational and are never executed by the service.

Each run snapshots the retrieved chunk IDs and excerpts and records the retrieval state (`no_sources`, `no_matches`, `retrieved`, or `unavailable`). The model may cite only the chunk IDs supplied with that run; the API rejects unknown citations. Workspace knowledge is reference material, not proof that the investigated runtime exhibited a behavior. If retrieval fails, analysis can continue using investigation evidence alone and records that limitation.

After configuring the key and applying migrations, the frontend's investigation detail page can start an analysis and show the latest run and prior history. The same API can be exercised directly with a bearer token:

```bash
curl -X POST \
  "http://localhost:8000/api/v1/workspaces/${WORKSPACE_ID}/investigations/${INVESTIGATION_ID}/analyze" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"

curl \
  "http://localhost:8000/api/v1/workspaces/${WORKSPACE_ID}/investigations/${INVESTIGATION_ID}/analyses" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

Analysis requests are limited per authenticated user using `AI_REQUESTS_PER_HOUR`; the limit is enforced against persisted run records. This is separate from authentication rate limiting, which is not yet implemented. Request logs include a generated request ID, method, path, status, and elapsed time, but do not log request/response bodies, authorization headers, or provider credentials. Analysis logs use run/request IDs, safe error codes, duration, and retrieval status.

### Generated test cases and manual verification

Completed analyses can include up to five generated test-case suggestions. These are stored with their source analysis and are shown as suggestions only; **the backend never executes generated test code**. Existing generated suggestions are backfilled into the test-case table by migration `0005_test_case_verification`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}/test-cases` | List generated suggestions |
| `GET` | `/workspaces/{workspace_id}/investigations/{investigation_id}/test-cases/{test_case_id}/verifications` | List append-only manual verification history |
| `POST` | `/workspaces/{workspace_id}/investigations/{investigation_id}/test-cases/{test_case_id}/verifications` | Record a user-reported status (`passed`, `failed`, `blocked`, or `not_run`) |

Listing requires workspace membership; recording a verification requires contributor access. Verification notes and environment summaries are user-provided records and are not independently validated by running the suggested code.

### Workspace knowledge and retrieval

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/workspaces/{workspace_id}/knowledge/documents` | Upload a `.txt`, `.md`, or text-based `.pdf` file as multipart field `file` |
| `GET` | `/workspaces/{workspace_id}/knowledge/documents` | List indexed document status and metadata |
| `GET` | `/workspaces/{workspace_id}/knowledge/documents/{document_id}` | Get one document's processing status |
| `DELETE` | `/workspaces/{workspace_id}/knowledge/documents/{document_id}` | Delete a document and its chunks (owner/admin only) |
| `POST` | `/workspaces/{workspace_id}/knowledge/search` | Search relevant chunks with `{ "query": "...", "top_k": 5 }` |

Uploads are limited by `MAX_KNOWLEDGE_FILE_BYTES` (5 MiB by default), PDF page count, extracted text size, and per-document chunk count. The same-origin Next.js proxy applies a 6 MiB request-body ceiling, including multipart overhead. Documents are normalized, chunked, embedded, and stored as text chunks plus pgvector vectors; original uploaded bytes are not retained. Deleting a document cascades to its chunks. Duplicate normalized text is rejected within each workspace.

`KNOWLEDGE_CHUNK_TARGET_TOKENS`, `KNOWLEDGE_CHUNK_OVERLAP_TOKENS`, `KNOWLEDGE_EMBEDDING_BATCH_SIZE`, `KNOWLEDGE_RETRIEVAL_TOP_K`, `KNOWLEDGE_SIMILARITY_THRESHOLD`, and `EMBEDDING_MODEL` control processing and retrieval. The schema currently requires `VECTOR_DIMENSION=384`, matching `all-MiniLM-L6-v2`. PostgreSQL must have the pgvector extension; migration `0004_knowledge_retrieval` creates its vector index and workspace-scoped document tables. The embedding model loads lazily and requires model weights to be available to the backend host. The `/health/ai` endpoint reports whether a Gemini key is configured and whether the embedding model is loaded; it does not make a Gemini request or download the model.

### Backend tests

From `backend/` with the project environment activated, run:

```bash
python -m pytest -q tests
python -m compileall -q app alembic tests
alembic -c alembic.ini heads
```

The API tests use dependency overrides and mocks; they do not require PostgreSQL or download embedding weights. Apply the current migrations with `alembic upgrade head` before running the API against a database. The migration chain includes the core schema, evidence updates, analysis history, workspace knowledge retrieval, and generated test-case/manual verification history. Downgrades that would discard non-empty knowledge or verification data are intentionally blocked.

### Deployment and operations

The Compose file is a local-development setup, not a production deployment manifest. It reads the root `.env` file, not `.env.example`; after creating and configuring `.env`, start the services with:

```bash
docker compose up --build
```

After the services start, apply the database migration with `docker compose exec backend alembic upgrade head`. The backend uses the Compose service hostname `db` for PostgreSQL, while host-based local development uses `localhost`. Compose binds its development ports to loopback; configure an intentional reverse proxy and TLS termination before exposing a deployment. Provide non-placeholder database and JWT secrets through the deployment platform's secret manager, set `ENVIRONMENT=production`, `DEBUG=false`, and explicit CORS origins, and use managed PostgreSQL with backups and restore testing for production. Do not expose `.env`, Gemini credentials, or database credentials to frontend/browser settings.

The backend image runs the application as a non-root user. Run Alembic as a separately reviewed release step; the application does not modify schema at startup. `GET /health` is liveness; `GET /ready` performs `SELECT 1` against PostgreSQL and returns `503` when the database is unavailable. `GET /health/ai` reports only whether the Gemini key is configured and whether the embedding model is already loaded; it does not call Gemini or download model weights. Returned application responses include `X-Request-ID`; unhandled request exceptions are logged with their request ID.

`docker/init-db.sql` enables pgvector and `uuid-ossp` only when PostgreSQL initializes a new data directory; migrations also ensure the required vector extension. Initialization SQL is not replayed for an existing volume. The PostgreSQL data volume is persistent; do not remove it to rerun initialization. No live PostgreSQL migration or container validation is claimed unless explicitly run in that environment.

For exact free-tier Neon, Render, and Vercel setup steps, service root directories, build/start commands, environment variables, migration procedure, proxy behavior, and current platform limits, see [docs/deployment-neon-render-vercel.md](./docs/deployment-neon-render-vercel.md).
