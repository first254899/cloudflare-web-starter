# Scaffold a project

Clone the starter repository or start from its GitHub template. The CLI runs locally with Bun and generates a new directory under the current working directory.

```sh
bun scripts/create-cloudflare-app.ts my-project
bun scripts/create-cloudflare-app.ts landing-page --profile static
bun scripts/create-cloudflare-app.ts team-dashboard --profile saas
bun scripts/create-cloudflare-app.ts handbook-qa --profile ai-rag
bun scripts/create-cloudflare-app.ts my-project --modules kv,queues-workflows --dry-run
```

Run without a name in an interactive terminal to choose the name, profile, and optional modules. `fullstack` is the default. `static` generates a Pages-only React project. `saas` installs the account and dashboard modules. `ai-rag` installs the mock-first document application. Run `bun scripts/enable-modules.ts <module> --dry-run` in a generated full-stack project for later additions.

Names contain 1–63 lowercase ASCII letters, digits, or internal hyphens. Existing paths, Windows device names, unknown modules, incompatible profiles, and file/config collisions are rejected. Regular generation installs packages and produces a frozen lockfile. If you use `--no-install` or resume after an installation failure, run `bun install` to refresh the lockfile and `bun x --no-install biome check --write .` to format generated files before running verification. A scaffold created with `--no-install` includes these steps in `PROJECT.md`. If module installation fails, review the applied file changes before resuming.

The scaffold is generated from a clean template checkout. Keep credentials in ignored environment files or provider secrets and keep the generated installation lockfile in version control. The CLI creates no remote resources.
