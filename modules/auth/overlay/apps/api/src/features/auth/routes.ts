import { bodyLimit } from "hono/body-limit";
import type { StarterApp } from "../../app";
import { allowFeatureCors } from "../../cors-policy";
import { createAuth, getSession } from "./auth";

export function enableSessionCors(prefix: string, methods: string[]) {
  allowFeatureCors({
    prefix,
    methods,
    headers: ["Accept", "Content-Type"],
    credentials: true,
  });
}

export function install(app: StarterApp) {
  enableSessionCors("/api/auth", ["GET", "POST"]);
  enableSessionCors("/api/v1/account", ["GET"]);
  app.use("/api/auth/*", bodyLimit({ maxSize: 32 * 1024 }));
  app.on(["GET", "POST"], "/api/auth/*", (c) =>
    createAuth(c.env).handler(c.req.raw),
  );
  app.get("/api/v1/account", async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session)
      return c.json(
        { error: { code: "UNAUTHENTICATED", message: "Sign in first." } },
        401,
      );
    return c.json({ name: session.user.name, role: session.user.role });
  });
  app.get("/api/v1/account/admin", async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session)
      return c.json(
        { error: { code: "UNAUTHENTICATED", message: "Sign in first." } },
        401,
      );
    if (session.user.role !== "admin")
      return c.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "Administrator access required.",
          },
        },
        403,
      );
    return c.json({ role: "admin" });
  });
}
