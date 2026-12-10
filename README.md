# Cloudflare Web Starter

A Bun Workspaces template for a React SPA on Cloudflare Pages and a separate Hono REST API on Cloudflare Workers. The included health page demonstrates a Worker request through TanStack Query and validates the result against a shared Zod schema.

## Start a project

On GitHub, select **Use this template → Create a new repository**. Clone the new repository. Use Bun 1.4.5 and Node.js 24 LTS, then run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [the local frontend](http://127.0.0.1:5173) or [the Worker health endpoint](http://127.0.0.1:8787/api/v1/health). To run either process separately, use `bun run dev:web` or `bun run dev:api`. Local development uses Wrangler's local runtime and needs no Cloudflare account or bindings. Ports 5173 and 8787 must be available. If native Windows `workerd` fails to start, run the repository under Ubuntu in WSL with Linux versions of Node and Bun.

The web app uses the local Worker proxy by default. For an HTTPS Worker, copy `apps/web/.env.example` to `apps/web/.env.local` and set `VITE_API_ORIGIN` to the bare Worker origin. Add the local frontend origin to that Worker's allowlist if you intend to make requests to it from your browser. Treat all `VITE_*` values as public.

## Scaffold a profile

Run `bun scripts/create-cloudflare-app.ts my-project --profile fullstack` from a clean template checkout. Use `static` for Pages-only, `saas` for the authenticated dashboard, or `ai-rag` for mock-first document Q&A. Add optional integrations with `bun scripts/enable-modules.ts <module> --dry-run`. See the [CLI guide](docs/cli.md), [module catalog](docs/optional-modules.md), [reference apps](examples/README.md), and [agent skill installation](docs/agent-skill.md).

## Verify changes

| Command             | Result                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------- |
| `bun run lint`      | Biome lint, formatting, and import checks                                               |
| `bun run format`    | Apply Biome formatting                                                                  |
| `bun run typecheck` | Generate Worker types and check strict TypeScript                                       |
| `bun run test`      | Run Vitest in the local Workers runtime                                                 |
| `bun run build`     | Build static Pages assets and bundle the Worker with Wrangler in dry-run mode           |
| `bun run check`     | Run lint, type checking, Vitest, and both builds                                        |
| `bun run test:e2e`  | Build and serve the Pages site, start a separate local HTTPS Worker, and run Playwright |

Install the browser once with `bun x --no-install playwright install chromium`. On Linux, add `--with-deps` if browser system libraries are missing. Playwright uses port 4173 for local Pages and port 8787 for a separate HTTPS Worker. It builds with the local Worker origin even if your shell or Vite dotenv files point at a deployed API. Playwright accepts the local development certificate. Stop any process already using those ports before running the suite.

## Deploy to Cloudflare

Only proceed after the project owner approves provisioning or release. Start with [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) and check [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) for the project. The base app needs a Pages project and two Worker environments for independent preview and production releases.

1. Choose a Pages project name and unique Worker names in `apps/api/wrangler.jsonc`. Replace each `FRONTEND_ORIGINS` value with the exact environment-specific origin. Use `https://preview.<project>.pages.dev` for the stable preview branch alias and `https://<project>.pages.dev` or your custom origin for production. Add further origins only by listing them explicitly, separated by commas.
2. If your GitHub plan supports environments for the repository visibility, create separate `preview` and `production` environments. Set each environment's `CLOUDFLARE_ACCOUNT_ID` variable and scoped `CLOUDFLARE_API_TOKEN` secret. Keep deployment credentials at environment scope. Restrict each environment to its corresponding branch, and require a production reviewer where GitHub supports that rule. The workflow requires a manual dispatch and runs the full CI suite for the selected commit. On GitHub Free with a private repository, keep Cloudflare credentials local and run the authorized Wrangler release from a green commit as described below. [GitHub environment availability](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
3. Push the `preview` branch and run **Deploy Worker** on it with target `preview`, or follow the authorized local release instructions below. Use the Worker URL printed by Wrangler as the Pages preview API origin. Create a Git-integrated Pages project after approval, with production branch `main`. Disable automatic production deployments and allow preview deployments for the `preview` branch. Project creation can trigger an initial build, so complete the initial production setup only after approval. [Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Branch deployment controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)
4. Set the Pages build root to the repository root, the build command to `bun install --frozen-lockfile && bun run --filter @starter/web build`, and the output directory to `apps/web/dist`. Set `SKIP_DEPENDENCY_INSTALL=true`, `BUN_VERSION=1.4.5`, `NODE_VERSION=24.22.1`, and the appropriate `VITE_API_ORIGIN` separately for preview and production. Use the stable preview alias to test the browser API call. A hash-based preview URL needs its own exact allowlist entry. [Pages build image](https://developers.cloudflare.com/pages/configuration/build-image/)
5. For production, choose a green `main` commit and obtain explicit release approval. Run **Deploy Worker** from `main` with target `production`, or follow the authorized local release instructions below. From the same commit, set `VITE_API_ORIGIN` to the deployed production Worker HTTPS origin and set `CF_PAGES=1` so the build requires it. With Wrangler authenticated for the Pages project, run:

   ```sh
   bun install --frozen-lockfile
   bun run --filter @starter/web build
   cd apps/api
   bun x --no-install wrangler pages deploy ../web/dist --project-name <pages-project> --branch main
   ```

6. Check the Worker health response and confirm that the released Pages site shows **API online**. Record the Pages deployment, Worker version, and commit. Use the prior compatible Worker version and Pages deployment for rollback. Review data compatibility before rolling back after migrations. [Worker rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) · [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

For an approved local Worker release, run `bun scripts/check-release-config.ts preview` or `bun scripts/check-release-config.ts production` from the root, then authenticate Wrangler with credentials scoped to the intended account, check out the green `preview` or `main` commit, and run `bun x --no-install wrangler deploy --env preview --no-x-provision --autoconfig=false` from `apps/api`. Use `--env production` for an explicitly approved production release. The workflow uses the same flags to disable automatic binding provisioning and framework detection.

Use Wrangler secrets for Worker runtime secrets, separately for each environment. Enable monitoring as needed after reviewing service quotas. The deployment workflow handles the Worker. Pages remains a separate static project.

## Extend the starter

Add features in the corresponding app's `src/features` directory. Put browser/API contracts in `packages/shared`. To add a shadcn component, run `bun x shadcn@latest add <component>` from `apps/web` and review the generated files and dependencies.

See the [optional modules](docs/optional-modules.md), [specification](SPEC.md), and [architecture](ARCHITECTURE.md).

See the [security review](docs/security-review.md), [release checklist and troubleshooting](docs/release.md), and [changelog](CHANGELOG.md).

## License

This project is available under the [MIT License](LICENSE).
