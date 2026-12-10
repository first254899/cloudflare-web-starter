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
