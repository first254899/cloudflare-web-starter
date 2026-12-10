import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { healthRoutes } from "./features/health/routes";

export const app = new Hono<{ Bindings: { FRONTEND_ORIGINS: string } }>();

app.use("*", secureHeaders());
app.use("*", async (c, next) => {
  const allowedOrigins = c.env.FRONTEND_ORIGINS.split(",").map((origin) =>
    origin.trim(),
  );
  c.header("Cache-Control", "no-store");
  return cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : undefined),
    allowMethods: ["GET", "HEAD"],
    allowHeaders: ["Accept"],
  })(c, next);
});

app.route("/api/v1/health", healthRoutes);

app.notFound((c) =>
  c.json({ error: { code: "NOT_FOUND", message: "Route not found." } }, 404),
);

app.onError((_error, c) => {
  console.error("Worker request failed");
  return c.json(
    { error: { code: "INTERNAL_ERROR", message: "Request failed." } },
    500,
  );
});
