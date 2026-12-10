# Module catalog

Run these commands from the full-stack starter root. Install modules in a clean checkout or commit your current work first.

```sh
bun scripts/enable-modules.ts auth kv --dry-run
bun scripts/enable-modules.ts auth kv
bun install --frozen-lockfile
bun run check
```

Each module has a checked-in manifest and overlays in `modules/`. The installer resolves prerequisites, checks destination files and config keys before writing, and records installed modules in `.starter-modules.json`. Check the printed files and commit them with the regenerated lockfile. Repeating an installed selection is a no-op. The installer expects a JSON-compatible Wrangler file, including when its extension is `.jsonc`. Use a clean migration history for the bundled auth snapshot. Projects with custom migrations should adapt the schema and generate their own compatible migration.

| Module             | Prerequisites           | What you get                                                                                     |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `d1`               | None                    | Drizzle schema, migrations, typed repository, local seed and public fixture read                 |
| `auth`             | `d1`                    | Better Auth, account UI, email/password sessions, roles and optional OAuth                       |
| `r2`               | `auth`                  | Private owner-scoped upload, download, and deletion of UTF-8 text files                          |
| `kv`               | None                    | Namespaced cache helpers with TTL and invalidation                                               |
| `durable-objects`  | None                    | SQLite-backed counter, idempotent result storage, and fixed-window quota                         |
| `queues-workflows` | `durable-objects`       | Job producer/consumer, bounded retries, dead-letter configuration, and persistent workflow steps |
| `rag`              | `r2`, `durable-objects` | Private document ingest, retrieval, citations, usage caps, and opt-in cloud provider             |
| `dashboard`        | `auth`                  | Authenticated CRUD reference app with shared Zod contracts                                       |
| `rag-app`          | `rag`                   | Authenticated mock-first document Q&A reference app                                              |

See the [utility recipes](utilities.md) for Turnstile, Cron Triggers, email delivery, i18next, PWA, Zustand, React Hook Form, and Recharts. These recipes are documentation and require project-specific integration.

## D1 and Drizzle

Run `bun run db:migrate:local` and optionally `bun run db:seed:local`. Visit the local Worker's `/api/v1/sample-items` to see the seeded fixture. Author schemas under `apps/api/src/db` and run `bun run db:generate`. Review the SQL and commit it with the Drizzle journal and snapshots. The sample repository needs the caller's authenticated owner ID for private operations. Apply a reviewed migration locally and in preview before production. [D1 migration documentation](https://developers.cloudflare.com/d1/reference/migrations/)

The generated Wrangler config uses a local fixture ID and deliberately distinct remote placeholders. Set approved real database IDs in the named environments. Keep the preview and production databases separate.

## Better Auth

Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars`, set `BETTER_AUTH_SECRET` to a newly generated secret of 32 or more characters, and run the local migrations. `openssl rand -hex 32` is one way to generate a secret. Start the apps with `bun run dev` and go to `/register` or `/login` through the Vite origin on port 5173. The API returns account information and independently enforces admin access. Registration always creates a standard user. Make admin changes through a reviewed operations procedure for the intended database.

For hosting, configure each Worker's bare HTTPS `BETTER_AUTH_URL`, allow the exact Pages frontend origin via `FRONTEND_ORIGINS`, and deploy on same-site HTTPS domains such as `app.example.com` and `api.example.com`. Put `BETTER_AUTH_SECRET` and any social credentials in the corresponding Worker's secrets. Use separate secrets per environment. The default module uses cookie sessions, Better Auth trusted-origin and CSRF checks, route-specific credentialed CORS, and D1-backed throttling. Browser requests carrying credentials must come from a configured origin.

Google and GitHub OAuth are configured only when both values are provided for the provider, using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` or `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Register the callback URL `<worker-origin>/api/auth/callback/<provider>` and add OAuth buttons using `authClient.signIn.social` if exposing social sign-in. Provider callbacks were not exercised locally.

Before publicly offering account verification or password recovery, connect and test a verified email sender. Configure Better Auth's verification and reset callbacks and confirm expiry, invalid-token handling, and rate limits. The starter provides email/password sessions with no outbound email. [Better Auth options](https://better-auth.com/docs/reference/options)

## R2 and KV

The R2 example accepts authenticated `POST /api/v1/files` with a raw `text/plain` request of up to 256 KiB. `GET` and `DELETE /api/v1/files/:id` operate only in the signed-in owner's namespace. Downloads are attachments. Keep private buckets private and enforce authorization in the Worker. For public assets, use a separate approved public bucket/custom domain and a reviewed upload pipeline. Add account-specific storage quotas and retention before accepting public signups. [R2 local storage](https://developers.cloudflare.com/r2/local-development/)

KV provides cache read, write, and invalidate operations. Start with short TTLs. Cross-location reads and deletes are eventually consistent. Use D1 or Durable Objects for transactions, idempotency, or authorization decisions. [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/)

## Queues, Workflows, and Durable Objects

Call `enqueue(env.JOBS, message, stableJobId)` from an authorized Worker feature. A worker acknowledges completed or deliberately discarded invalid deliveries, retries failures, and uses configured dead-letter handling after the retry limit. Reuse the same job ID across retries. The sample persists one result per ID in a Durable Object. Use a transactional outbox or a provider's idempotency key before applying irreversible external effects. To run the sample workflow, call `env.JOB_WORKFLOW.create({ id, params: { id, message } })`. Its labeled steps validate, normalize, and persist output.

Local tests exercise emulator delivery, deduplication, and workflow completion. Queue latency, retry scheduling, dead-letter operations, and production quotas require Cloudflare-side validation. When authorized, create queues separately and replace both named-environment placeholders. For total ordering or presence across clients, use a Durable Object per coordination key. The sample Durable Object has no public RPC endpoint. [Workflows local development](https://developers.cloudflare.com/workflows/build/local-development/)

## AI and RAG

The app uses deterministic lexical embeddings and extractive answers locally. Documents are owner-scoped in R2. The API enforces byte and character limits and uses Durable Objects for per-user request limits. Source excerpts come from storage and render as text in the browser.

Cloud mode requires deliberate configuration of an `AI` Workers AI binding, a `VECTORS` Vectorize index, `RAG_MODE=cloud`, `RAG_EMBEDDING_MODEL`, and `RAG_ANSWER_MODEL`. The embedding model output must match the index dimensions. Preview and production need separate indexes and storage. Vector indexing is asynchronous, so a recently ingested document may need a later query. Configure budget enforcement, retention, moderation, and service limits before accepting real traffic. An external provider can implement the same `Provider` interface with its own authentication and quotas. No inference is needed for local tests. Keep OCR, ASR, training and GPU work outside Workers. [Vectorize API](https://developers.cloudflare.com/vectorize/reference/client-api/)
