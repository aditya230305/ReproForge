# Neon + Render + Vercel deployment

This guide deploys the existing Next.js frontend to Vercel, the FastAPI backend to Render, and PostgreSQL with pgvector to Neon. It does not change application architecture or run migrations automatically at startup.

## 1. Create the Neon database

1. Create a Neon project and choose PostgreSQL 16 to match local development.
2. In the Neon Console, copy both connection strings:
   - **Pooled** URL for the application.
   - **Direct/unpooled** URL for Alembic migrations.
3. Keep the connection strings in your password manager or hosting secret settings. Do not put them in Git or paste them into logs.

Neon supports pgvector on its plans. Migration `0004_knowledge_retrieval` creates the `vector` extension if needed and installs the vector schema and index. No database or volume reset is required.

The application uses SQLAlchemy's `postgresql+asyncpg` driver. For the pooled Neon URL, change its scheme from `postgresql://` to `postgresql+asyncpg://` and retain its hostname, credentials, database, and query parameters. The settings layer converts Neon `sslmode` into asyncpg's `ssl` option and removes libpq-only `channel_binding` from the async URL; asyncpg still requires TLS but does not support libpq's separate channel-binding parameter. It derives the synchronous migration URL from the original settings URL; set `SYNC_DATABASE_URL` explicitly to Neon’s **direct** endpoint so migrations do not run through PgBouncer.

Use the direct URL with the `postgresql+psycopg2://` scheme for `SYNC_DATABASE_URL`. It may retain Neon’s `sslmode=require` and `channel_binding=require` parameters.

## 2. Deploy the backend to Render

Create a **Web Service** connected to the repository and `main` branch:

| Render setting | Value |
|---|---|
| Root Directory | `backend` |
| Runtime | Python |
| Python version | `3.11.18` (`PYTHON_VERSION`) |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `python -m app` |
| Health Check Path | `/ready` |
| Instance Type | Free for evaluation only |

Render supplies `PORT`; do not set a fixed port. The app binds to `0.0.0.0` and uses the injected value.

Set these Render environment variables. Enter real credentials only in the Render dashboard:

| Variable | Value |
|---|---|
| `ENVIRONMENT` | `production` |
| `DEBUG` | `false` |
| `DATABASE_URL` | Neon pooled URL using `postgresql+asyncpg://...` |
| `SYNC_DATABASE_URL` | Neon direct URL using `postgresql+psycopg2://...` |
| `JWT_SECRET_KEY` | A unique random secret of at least 32 characters |
| `BACKEND_CORS_ORIGINS` | JSON array containing the exact Vercel origin, e.g. `["https://your-project.vercel.app"]` |
| `GEMINI_API_KEY` | Google AI Studio key; required only for Gemini analysis |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODELS` | Optional comma-separated fallback models; defaults to `gemini-3.5-flash-lite` |
| `GROQ_API_KEY` | Optional Groq key; when set, `AI_PROVIDER=auto` selects Groq |
| `GROQ_MODEL` | Optional; defaults to `openai/gpt-oss-20b` |
| `AI_PROVIDER` | Optional; `auto` (default), `groq`, or `gemini` |
| `EMBEDDING_MODEL` | Optional; defaults to `all-MiniLM-L6-v2` |
| `VECTOR_DIMENSION` | `384` |
| `MAX_KNOWLEDGE_FILE_BYTES` | `4000000` (recommended for Vercel's request-size limit) |
| `KNOWLEDGE_EMBEDDING_BATCH_SIZE` | `1` (recommended to reduce inference memory) |

`GEMINI_API_KEY` is a `SecretStr` and is not included in health responses. Do not set `NEXT_PUBLIC_*` variables for secrets.

### Apply migrations before serving traffic

Free Render web services do not provide shell access or one-off jobs. Apply migrations from a trusted local machine or CI runner with network access to Neon, before relying on the deployed service. In the ignored local `.env` file, set the pooled `DATABASE_URL` and direct `SYNC_DATABASE_URL` values above, then run:

```bash
cd backend
alembic upgrade head
```

This applies the existing forward migration chain. Review migration changes before applying them to any database containing important data. The application does not run schema migrations during startup.

## 3. Deploy the frontend to Vercel

Import the same GitHub repository as a Vercel project:

| Vercel setting | Value |
|---|---|
| Framework Preset | Next.js |
| Root Directory | `frontend` |
| Node.js Version | `22.x` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | Leave the Next.js default |

Vercel runs Next.js route handlers; there is no separate production start command to configure. Set this server-side environment variable for Production (and Preview if previews should use the backend):

| Variable | Value |
|---|---|
| `BACKEND_API_URL` | `https://<your-render-service>.onrender.com/api/v1` |

Do not set a database URL, JWT secret, or Gemini key in the Vercel project. The browser calls same-origin `/api/backend/...` routes. Those server-side routes forward the request to Render, read the HttpOnly session cookie, and attach the bearer token. This keeps the browser on one origin and avoids cross-origin cookie requirements. Keep `BACKEND_CORS_ORIGINS` restricted to your exact Vercel production origin (and any custom frontend domain); wildcard origins are rejected in production. Preview deployments also use the proxy and do not require permissive backend CORS.

The auth cookie is host-only, `HttpOnly`, `Secure` in production, and `SameSite=Lax`. Vercel serves the UI and cookie on the same origin; the browser does not send the cookie directly to Render.

## 4. Data persistence and uploads

Investigation data, evidence text, analysis history, test suggestions, verification history, knowledge document metadata, extracted text chunks, and embeddings are stored in PostgreSQL. Uploaded binary bytes are read and processed in memory; they are not saved to Render's filesystem or retained as binary database blobs. The embedding model is downloaded lazily to a local cache; that cache may be lost on a Render restart or spin-down and downloaded again. It is not user data.

Vercel Functions currently limit request bodies to 4.5 MB by default. The frontend proxy itself allows up to 6 MiB, but the platform limit applies first. Set Render's `MAX_KNOWLEDGE_FILE_BYTES=4000000` so a 4 MB file plus multipart overhead stays below Vercel's limit. The limit can remain at its 5 MiB default in non-Vercel environments.

## 5. Free-tier limitations

Free tiers are suitable for evaluation, not a production availability commitment:

- **Render Free web service:** 512 MB RAM and 750 free instance hours per workspace per month. It spins down after 15 minutes without inbound traffic and typically takes about a minute to wake. Its filesystem is ephemeral and there is no persistent disk or shell/one-off job access. Render may restart free services and documents that they should not be used for production applications.
- **Embedding inference:** `sentence-transformers` and PyTorch plus model weights can be memory-heavy relative to Render's 512 MB. Lazy loading and batch size `1` reduce initial and batch pressure, but do not guarantee inference will fit. Validate knowledge upload/search on the actual service; move to a larger backend plan if it restarts or runs out of memory.
- **Neon Free:** 100 CU-hours per project, 1 GB storage per project, 20 GB total storage per account, up to 2 CU autoscaling, and 5 GB public network transfer per project. Compute suspends after five minutes idle, so the first database-backed request after inactivity may be slower. Monitor storage, compute, and egress.
- **Vercel Hobby Functions:** 2 GB maximum memory and 300-second maximum duration with Fluid Compute, but the default request body limit is 4.5 MB. This is why the knowledge upload cap is lower when proxied through Vercel.
- **End-to-end cold starts:** Render and Neon can both be idle at the same time. The first request may wait for the backend and database to wake; the UI may show a delay even though later requests are faster.

Check provider documentation before launch because plan limits can change:

- [Neon pgvector](https://neon.com/docs/extensions/pgvector), [connection pooling](https://neon.com/docs/connect/connection-pooling), and [pricing/limits](https://neon.com/pricing)
- [Render Python version](https://render.com/docs/python-version), [web services](https://render.com/docs/web-services), [health checks](https://render.com/docs/health-checks), and [free service limits](https://render.com/docs/free)
- [Vercel environment variables](https://vercel.com/docs/environment-variables) and [Function limits](https://vercel.com/docs/functions/limitations)
