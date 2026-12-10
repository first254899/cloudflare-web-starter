# Architecture

| Workspace         | Responsibility                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web`        | React Router SPA for Pages, with TanStack Query for server state and Tailwind/shadcn components |
| `apps/api`        | Hono Worker that owns `/api/v1/*`, response status codes, origin policy, and storage bindings   |
| `packages/shared` | Zod contracts imported and checked by both applications                                         |

The health page calls the Worker through the Vite proxy during local development. On Pages, the built SPA calls the configured Worker origin directly. The same Vite setting also adds that origin to the generated Pages Content Security Policy. The Worker independently checks the frontend origin against its environment-specific CORS allowlist. For this anonymous GET endpoint, requests carry no cross-origin credentials.

Group each feature's routes, validation, business logic, and storage access together when those layers are needed. The health feature only needs a route on the Worker and a query plus view on the frontend. Keep shared packages free of Cloudflare bindings, server secrets, and UI state.

Pages serves the static SPA and provides its route fallback. The Worker sets security and cache headers and returns a consistent JSON error shape. Unexpected errors expose a generic message and log a fixed event without request data. The frontend checks response status and validates the JSON with Zod before updating the UI.

The template uses a single preview branch and a separate named Wrangler environment for each release target. GitHub Actions runs verification before the manually triggered Worker deploy. Pages previews use Git integration. Production Pages releases use an explicitly approved upload of a verified commit. D1, Drizzle, Better Auth, R2, and KV have [opt-in instructions](docs/optional-modules.md).

Optional modules are manifest-driven source overlays. Installation copies feature code at build time, adds only selected dependencies and Wrangler bindings, and updates the marked entry points. Reference apps use the same modules as generated projects. The CLI creates a Pages-only project for the static profile and preserves separate frontend and API apps for other profiles.
