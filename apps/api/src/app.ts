import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { corsPolicy } from "./cors-policy";
import { healthRoutes } from "./features/health/routes";
import { installOptional } from "./optional";

export type StarterApp = Hono<{ Bindings: Env }>;
export const app: StarterApp = new Hono();

app.use("*", secureHeaders());
app.use("*", async (c, next) => {
  const allowedOrigins = c.env.FRONTEND_ORIGINS.split(",").map((origin) =>
    origin.trim(),
  );
  c.header("Cache-Control", "no-store");
  const policy = corsPolicy(c.req.path);
  return cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : undefined),
    allowMethods: policy?.methods ?? ["GET", "HEAD"],
    allowHeaders: policy?.headers ?? ["Accept"],
    credentials: policy?.credentials ?? false,
  })(c, next);
});

app.route("/api/v1/health", healthRoutes);
installOptional(app);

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
