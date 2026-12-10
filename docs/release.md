# 1.0.0 release checklist

- Verify the template default branch, all supported profiles, the generated lockfiles, local migrations, and the installed reference apps.
- Review the [security audit](security-review.md), deployment guard tests, and unresolved cloud-only features.
- Require a green PR and explicitly confirm repository visibility and the license decision. The repository currently has no license file. MIT is proposed for permissive reuse, subject to the owner's approval.
- Obtain explicit approval before merging, publishing packages or releases, or provisioning and deploying to Cloudflare. Review separate preview and production bindings, secrets, DNS names, quotas, and rollback instructions before an authorized release.

## Compatibility

| Environment                                    | Verification                                                                                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Ubuntu 22.04 in WSL with Bun 1.4.5 and Node 24 | Base, generated profiles, local Workers bindings, Chromium                                                                                      |
| GitHub Actions Ubuntu                          | Base CI and release configuration tests                                                                                                         |
| Native Windows with Bun 1.4.5                  | CLI and formatting. Native workerd previously failed on this machine. Use Ubuntu WSL for Worker development and tests.                          |
| macOS                                          | Supported tooling may run locally. This milestone did not exercise macOS.                                                                       |
| Cloudflare edge                                | Offline Wrangler dry runs only. Live bindings, DNS, OAuth, durable cloud retries, and billable inference require a later approved verification. |

## Troubleshooting

- **No API response locally**. Confirm Wrangler on port 8787 has started and Vite is running on 5173. Use the Vite origin for local authentication cookies, and confirm `BETTER_AUTH_URL` matches it.
- **Playwright cannot start**. Install Chromium and system dependencies. Stop other servers occupying ports 4173, 5173, or 8787. The main E2E suite uses Wrangler's local TLS certificate.
- **Works in preview but fails in production**. Verify the deployed Worker HTTPS origin in Pages, the exact Pages origin in Worker CORS, the generated CSP, and named environment bindings. Pages hash-based preview URLs require distinct allowlist entries.
- **Migration error**. Check the local migration status and the generated Drizzle snapshots. Never substitute production bindings to diagnose a local migration.
- **Module conflicts**. Use the dry run before installing and apply disputed changes manually when the target files or the migration history already differ.
