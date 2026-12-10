import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const proxy = { "/api": "http://127.0.0.1:8787" };
const webRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ command, mode }) => {
  const { VITE_API_ORIGIN } = loadEnv(mode, webRoot);
  let apiOrigin = "";
  if (VITE_API_ORIGIN) {
    const url = new URL(VITE_API_ORIGIN);
    if (
      url.protocol !== "https:" ||
      ![url.origin, `${url.origin}/`].includes(VITE_API_ORIGIN)
    ) {
      throw new Error("VITE_API_ORIGIN must be a bare HTTPS origin.");
    }
    apiOrigin = url.origin;
  }
  if (command === "build" && process.env.CF_PAGES === "1" && !apiOrigin) {
    throw new Error(
      "Set VITE_API_ORIGIN to the Worker HTTPS origin in Cloudflare Pages.",
    );
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "pages-security-headers",
        apply: "build",
        generateBundle() {
          const connect = apiOrigin ? `'self' ${apiOrigin}` : "'self'";
          this.emitFile({
            type: "asset",
            fileName: "_headers",
            source: [
              "/*",
              "  Content-Security-Policy: default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; connect-src " +
                connect,
              "  X-Content-Type-Options: nosniff",
              "  Referrer-Policy: strict-origin-when-cross-origin",
              "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
              "",
            ].join("\n"),
          });
        },
      },
    ],
    define: { __API_ORIGIN__: JSON.stringify(apiOrigin) },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { proxy },
    preview: { proxy },
  };
});
