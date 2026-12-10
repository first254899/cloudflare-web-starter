import { defineConfig } from "@playwright/test";

const pagesOrigin = "http://127.0.0.1:4173";
const workerOrigin = "https://127.0.0.1:8787";
const apiDirectory = "apps/api";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: pagesOrigin, ignoreHTTPSErrors: true },
  webServer: [
    {
      command: `bun run dev --local-protocol https --var FRONTEND_ORIGINS:${pagesOrigin}`,
      cwd: apiDirectory,
      url: `${workerOrigin}/api/v1/health`,
      ignoreHTTPSErrors: true,
      env: { WRANGLER_SEND_METRICS: "false" },
    },
    {
      command:
        "bun run --cwd ../.. --filter @starter/web build && bun x --no-install wrangler pages dev ../web/dist --ip 127.0.0.1 --port 4173",
      cwd: apiDirectory,
      url: pagesOrigin,
      env: {
        CF_PAGES: "1",
        VITE_API_ORIGIN: workerOrigin,
        WRANGLER_SEND_METRICS: "false",
      },
    },
  ],
});
