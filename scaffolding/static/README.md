# Cloudflare Pages starter

This profile runs a static React Router frontend on Cloudflare Pages.

```sh
bun install --frozen-lockfile
bun run dev
bun run check
bun x --no-install playwright install chromium
bun run test:e2e
```

If the project was created with `--no-install`, complete the setup in `PROJECT.md` first and commit the resulting lockfile. The local site runs on port 5173. Playwright serves the production build on port 4173.

After explicit release approval, create a Pages project with the repository root as the build root, `bun install --frozen-lockfile && bun run build` as the build command, and `apps/web/dist` as the output directory. Set `SKIP_DEPENDENCY_INSTALL=true`, `BUN_VERSION=1.4.5`, and Node.js 24 in Pages. Disable automatic production deployments if releases require an approval gate. This profile requires no Worker or API origin. [Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
