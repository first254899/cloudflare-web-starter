# Milestones

- [x] Workspace foundation, Vite frontend, Hono Worker, and shared health contract. Lint, types, one Worker integration test, and both builds passed in Ubuntu WSL.
- [x] Security baseline, shadcn/ui, and browser coverage. Lint, types, four Worker tests, both builds, and two Chromium tests passed in Ubuntu WSL.
- [x] GitHub Actions, optional module guides, deployment instructions, and GitHub template setup. The full suite passed again in Ubuntu WSL, along with actionlint, both Worker environment dry runs, a build with the Pages API origin, and a local smoke test of both development servers.

Cloudflare resources and optional modules are activated by projects created from the template after project-specific approval. The base starter and its checks run locally without cloud bindings.

## P2 | Integration testing and hardening

- [x] Verified the original template and hardened copy with a frozen install in Ubuntu WSL. The baseline passed lint, type checking, four Vitest tests, both builds, and two Playwright tests.
- [x] Restricted CORS preflight to the documented methods and headers. Seven Workers-runtime tests passed, including checks for allowed browser GETs, opaque and lookalike origins, and unknown request headers.
- [x] Ran three Chromium tests against locally served Pages assets and a separate HTTPS Worker. Verified the actual CORS response, retry after an invalid response, and browser enforcement of the built CSP. The suite passed with an unrelated shell API origin.
- [x] Passed lint, strict type checking, both builds, actionlint, the local dev proxy smoke test, and five preview/production branch-guard cases. Missing and invalid Pages API origins failed as expected. Preview and production Worker dry runs used distinct bindings and disabled auto-provisioning.

Live Cloudflare credentials, custom domains, and release execution are outside the local checks. Optional modules remain opt-in.

## ## P3–P8 | Starter ecosystem

- [x] P3. Added opt-in D1/Drizzle, Better Auth, private R2, KV, Durable Objects, Queues/Workflows, and RAG modules. Each installed independently in WSL. The combined suite passed 18 Workers tests. Applied and seeded both local migrations. Drizzle generation reported no schema drift. Added dependency-free utility recipes.
- [x] P4. Added isolated account, CRUD dashboard, and mock Q&A reference apps. The combined Chromium reference suite passed all 3 tests. The dashboard Worker test also verifies separate users and rejects untrusted write origins.
- [x] P5. Generated static, fullstack, saas, and ai-rag profiles. Their applicable Vitest totals were 0, 7, 10, and 14. Browser totals were 1, 3, 2, and 2. Dry-run, traversal, reserved names, existing target, secret exclusion, module collision, and symlink checks passed. Windows CLI dry run, generation, and collision refusal passed.
- [x] P6. Added the portable skill, references, templates, and installation instructions. The skill validator passed. The global skill was preserved.
- [x] P7. Passed workflow lint, 3 release configuration tests, and both deployment dry runs. Fixed an optional Drizzle tooling advisory with scoped esbuild overrides. Bun reported no advisories in the base or combined installation after the fix.
- [x] P8. Prepared the 1.0.0 release notes, module and profile guides, compatibility matrix, troubleshooting, audit, and release checklist. The repository remains ready for review, with license selection and any live deployment awaiting owner approval.

The final base check used frozen installation, `bun run check`, and `bun run test:e2e` in WSL. All exited 0. Those commands cover lint, strict types, 7 Vitest tests, both production builds, and 3 Chromium tests. The installed module combination passed frozen installation, migration generation, migrations and seed, and `bun run check` with exit 0. The separate reference suite also exited 0.

Earlier runs exposed workerd cold-start contention, shared registration throttles in browser fixtures, and a scaffold copy error after exclusive directory creation. The fixed tests limit emulator concurrency, use separate reference state, verify cross-owner access at the HTTP layer, and safely copy into the exclusively created directory.

Live credentials, production domains, OAuth callbacks, real email, cloud-only delivery guarantees, and paid inference remain outside the verification. No resources were provisioned.

## PR #1 review follow-up

- [x] Reject wildcard HTTPS hostnames in frontend and Better Auth origins, and reject shared Better Auth URLs across preview and production.
- [x] Document deferred installation and formatting in the generated project guide. CI scaffolds a SaaS fixture with `--no-install`, follows its guide, reinstalls from the resulting frozen lockfile, and checks lint.
- [x] Passed frozen install, lint, strict types, 7 Worker tests, both builds, 6 script tests, 3 Playwright tests, and actionlint in WSL. All 6 script tests also passed on native Windows.
