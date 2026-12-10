# Contributor instructions

This repository follows Universal Cloudflare Web Stack v1.0.0. Read [SPEC.md](SPEC.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [TASKS.md](TASKS.md) before changing scope or architecture.

- Use Bun Workspaces. Commit changes to `bun.lock` with dependency changes.
- Keep the React frontend on Cloudflare Pages and the Hono API on a separate Cloudflare Worker. Put feature code under each app's `src/features` and shared Zod contracts in `packages/shared`.
- Maintain strict TypeScript, parse external input before using it, and enforce authorization on the Worker when adding protected routes.
- Add bindings and dependencies only for features that use them. Preserve separate preview and production resources and secrets.
- Run `bun run check` for each milestone. Run `bun run test:e2e` for browser-facing, routing, and release changes. Record checks and actual results in `TASKS.md`.
- Keep Cloudflare provisioning, paid services, production releases, and destructive production migrations behind explicit approval.

- Keep optional dependencies and source overlays in modules. Exercise the generated profile and test its actual binding setup before marking a module complete.
