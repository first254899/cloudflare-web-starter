# Architecture

Keep the frontend on Cloudflare Pages and the Hono REST API on a separate Worker. Let the browser call the deployed Worker origin directly and use Vite's proxy locally. Place features under each app's `src/features` and reusable API contracts under `packages/shared`. Keep durable coordination and service bindings in the Worker.
