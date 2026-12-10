---

name: cloudflare-web-stack
description: Scaffold, implement, review, or prepare releases for free-first web projects using React, Hono, Cloudflare Pages, and separate Workers. Use for choosing a Cloudflare starter profile, opting into bindings, and verifying changes locally.
---

# Universal Cloudflare Web Stack v1.0

Read the existing project's `AGENTS.md`, `SPEC.md`, `ARCHITECTURE.md`, and `TASKS.md`. Honor the approved architecture. Work in plan mode when the user only requests a plan. Otherwise gather only requirements that change scope, such as users, persistence, authentication, integrations, and release boundaries. Put explicit acceptance criteria in the specification.

For a new project, use the [GitHub template](https://github.com/first254899/cloudflare-web-starter) or clone it and run `bun scripts/create-cloudflare-app.ts my-project --profile fullstack`. Select `static`, `fullstack`, `saas`, or `ai-rag` according to required capabilities. Preview module resolutions with `--dry-run`. In an existing project, enable only the modules the agreed feature needs.

Implement and verify each milestone. Run the frozen install, lint, type checks, Vitest, both relevant production builds, and browser checks for affected flows. Use local emulators and mock providers by default. Update the task record with results. Obtain explicit approval before provisioning infrastructure, using billable services, or releasing to production.

## References

- Profile selection and application layout. [Technology stack](references/tech-stack.md) · [Architecture](references/architecture.md)
- Changes to web or API features. [Frontend](references/frontend.md) · [Backend](references/backend.md) · [Coding conventions](references/coding-conventions.md)
- Data, session, or optional integrations. [Database](references/database.md) · [Authentication](references/authentication.md) · [Module selection](references/modules.md)
- Reviews, verification, and release preparation. [Security](references/security.md) · [Testing](references/testing.md) · [Deployment](references/deployment.md)

Use the [project document templates](assets/templates/) when bootstrapping a repository without equivalent documents.
