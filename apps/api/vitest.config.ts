import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: { bindings: { FRONTEND_ORIGINS: "https://web.example.test" } },
    }),
  ],
  test: { include: ["test/**/*.test.ts"], maxWorkers: 2, testTimeout: 15_000 },
});
