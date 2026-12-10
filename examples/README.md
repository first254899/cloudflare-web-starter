# Reference applications

Generate these projects separately so optional bindings and dependencies stay out of the base template.

```sh
bun scripts/create-cloudflare-app.ts example-dashboard --profile saas
bun scripts/create-cloudflare-app.ts example-account --modules auth
bun scripts/create-cloudflare-app.ts example-rag --profile ai-rag
```

In the generated project, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and set a randomly generated local `BETTER_AUTH_SECRET`. Then run:

```sh
bun run db:migrate:local
bun run dev
```

Visit [registration](http://127.0.0.1:5173/register) on the local Vite origin. Use `/dashboard` for owned CRUD with searching, sorting, status filters, and pagination. Use `/account` for session and logout. Use `/ask` for document Q&A with deterministic source citations. Profile-specific source code lives under the matching module's `overlay/` directory and is copied into the generated project.

Run `bun run check` for runtime integration tests and `bun run test:reference` for Chromium. Install Chromium once with `bun x --no-install playwright install chromium`. Reference tests start the local Worker with an isolated fixture database and a test-only secret. Stop the dev servers before running browser tests.
