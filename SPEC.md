# Specification

Cloudflare Web Starter is a reusable, free-first full-stack GitHub template based on Universal Cloudflare Web Stack v1.0.0.

- Run a React SPA on Cloudflare Pages and a separate Hono REST API on Cloudflare Workers.
- Use strict TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide, React Router, TanStack Query, and shared Zod contracts.
- Develop from a Bun workspace without Cloudflare credentials or provisioned resources.
- Demonstrate the stack with an API health feature. The browser shows loading, online, and retryable error states.
- Run Biome, TypeScript, Vitest, and both production builds at each milestone. Cover the browser-to-Worker flow with Playwright.
- Keep D1 with Drizzle, Better Auth, R2, and KV opt-in. Provide local setup and deployment guidance without installing their dependencies in the base project.
- Enable the GitHub template setting. Cloudflare provisioning, paid services, and production releases require explicit approval.

The ecosystem includes isolated reference applications, a local Bun scaffolder, and a portable agent skill. Optional features must be installable on demand and work with local emulators or deterministic providers. The CLI validates names, shows dry runs, resolves dependencies, and rejects conflicting files.
