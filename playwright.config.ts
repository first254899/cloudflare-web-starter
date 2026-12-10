import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://127.0.0.1:4173" },
  webServer: [
    {
      command: "bun run dev:api",
      url: "http://127.0.0.1:8787/api/v1/health",
      env: { WRANGLER_SEND_METRICS: "false" },
    },
    {
      command: "bun run --filter @starter/web preview",
      url: "http://127.0.0.1:4173",
    },
  ],
});
