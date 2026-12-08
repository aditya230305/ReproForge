# ReproForge rebuild — product scope

## Purpose

ReproForge helps an engineer turn a software failure into an organized, reproducible, evidence-backed investigation, then track the work through resolution.

## User-facing functions

### Public and account access

- Public product page explains the investigation workflow and shows a clearly labeled illustrative preview.
- Sign up, sign in, sign out, and view/edit basic profile details.
- Helpful validation and recovery states for duplicate accounts, invalid input, expired sessions, slow services, and failed requests.
- Secure password hashing and HttpOnly, Secure, SameSite session cookies.

### Workspaces and collaboration

- Create a personal workspace on registration.
- Create, rename, select, and switch workspaces.
- List members and their roles; enforce workspace access on every record and API operation.
- Roles: owner, admin, member, viewer, with clear permissions and safe owner transfer/removal rules if team management is enabled.

### Investigation dashboard

- Show real workspace totals: open, actively investigated, resolved, and evidence count.
- Show a useful recent-investigations table and recent activity.
- Search, filter, sort, and paginate without losing the user's place when they open an item and return.
- Display severity and lifecycle state with both text and color.
- Show service/database health only when verified by live health checks; keep examples visibly marked as examples.

### Investigation records

- Create, view, edit, and (with confirmation and permission) delete an investigation.
- Capture a concise title, description, affected service/module, severity, status, and relevant dates.
- Track lifecycle: Open → Investigating → Hypothesized → Resolved or Closed; allow reopening with the change recorded.
- Scope every record to its workspace and show clear ownership and last-updated information.

### Evidence

- Add, view, edit, and delete evidence attached to an investigation.
- Evidence types: stack trace, log, code snippet, API request/response, documentation, error message, and note/other.
- Keep source, title, timestamps, and structured context with evidence; preserve readable formatting for code and logs.
- Validate content size and show clear guidance before unsupported or oversized uploads.

### Analysis and reproduction support

- Ask the configured AI provider to analyze selected investigation context and evidence.
- Return a structured summary: observed facts, likely causes, uncertainty, missing evidence, and suggested next debugging steps.
- Link claims to the source evidence used so engineers can verify them; clearly label model output as a suggestion.
- Keep analysis history, status, provider/model, and errors for each investigation.
- Generate proposed manual test cases with purpose, preconditions, input, expected result, and optional code.
- Record human verification as passed, failed, blocked, or not run, with notes and environment context. Never execute generated code automatically.

### Knowledge base and retrieval

- Add supported text or PDF reference documents to a workspace, show processing status, and remove documents.
- Extract and chunk content with useful source/page references; index it for workspace-scoped semantic retrieval.
- Search the knowledge base and cite matching documents/chunks in results or analysis.
- Enforce file/page/size limits and report extraction or indexing failures clearly.

### Analytics and preferences

- Show workspace counts and trends based on stored records, filterable by date/status/severity where useful.
- Offer a readable light/dark mode toggle, remember an explicit preference, and use the system preference until a choice is made.
- Keep a collapsible desktop sidebar and a usable compact mobile navigation.
- Provide accessible keyboard focus, sensible empty/loading/error states, and reduced-motion support.

## Rebuild delivery sequence

1. Create the replacement UI and validate the core flow and responsive behavior with illustrative data clearly labeled as such.
2. Implement and connect account, workspace, investigation, and evidence operations.
3. Deploy the replacement to a preview URL while the existing resume URL stays attached to its current production deployment.
4. Apply and verify database migrations; never rely on a connection-only health check as proof that the schema exists.
5. Add AI analysis, test-case history, knowledge indexing/search, and analytics; handle provider quotas and free-tier limits without hiding failures.
6. Verify signup through a non-sensitive controlled test, then verify the main investigation workflow and all important error/empty states.
7. Switch the existing Vercel production project/domain to the reviewed replacement only after preview and backend checks pass. Keep the prior production deployment available for rollback.

## Deployment direction

- Keep the existing Vercel project and production URL; do not delete or rename it during the rebuild.
- Recommended first deployment shape: Next.js UI and server-side API handlers on Vercel, PostgreSQL on Neon, with secrets set only in hosting environment settings.
- Retire Render from the request path only after the replacement backend provides equivalent feature coverage and the live URL cutover succeeds.
- Keep AI optional/configurable. Free provider quotas, cold starts, function limits, and database limits can change; the product must degrade gracefully when a provider sleeps, is rate-limited, or is not configured.
- Do not use synthetic uptime pings as a substitute for clear cold-start handling and real health checks.
