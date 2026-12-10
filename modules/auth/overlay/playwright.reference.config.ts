import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const localState = `.wrangler/reference/${randomUUID()}`;

export default defineConfig({
  testDir: "./reference-tests",
  use: { baseURL: "http://127.0.0.1:5173" },
  webServer: [
    {
      cwd: "apps/api",
      command: `bun x --no-install wrangler d1 migrations apply DB --local --persist-to ${localState} && bun run dev --persist-to ${localState} --var BETTER_AUTH_SECRET:test-only-reference-fixture-8NWYY4u26gtp`,
      url: "http://127.0.0.1:8787/api/v1/health",
      env: { WRANGLER_SEND_METRICS: "false" },
    },
    {
      command: "bun run dev:web",
      url: "http://127.0.0.1:5173",
      env: { VITE_API_ORIGIN: "" },
    },
  ],
});
