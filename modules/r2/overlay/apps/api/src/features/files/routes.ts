import type { StarterApp } from "../../app";
import { getSession, trustedOrigins } from "../auth/auth";
import { enableSessionCors } from "../auth/routes";
import { ownerFiles, readTextFile } from "./storage";

const prefix = "/api/v1/files";
const objectId =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function install(app: StarterApp) {
  enableSessionCors(prefix, ["GET", "POST", "DELETE"]);
  app.post(prefix, async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    if (!trustedOrigins(c.env).includes(c.req.header("Origin") ?? ""))
      return c.body(null, 403);
    if (
      c.req.header("Content-Type")?.split(";")[0].trim().toLowerCase() !==
      "text/plain"
    )
      return c.body(null, 415);
    const text = await readTextFile(c.req.raw.body);
    if (text === null)
      return c.json(
        {
          error: {
            code: "INVALID_FILE",
            message: "Provide a UTF-8 text file up to 256 KiB.",
          },
        },
        400,
      );
    return c.json(
      { id: await ownerFiles(c.env.FILES, session.user.id).put(text) },
      201,
    );
  });
  app.get(`${prefix}/:id`, async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    const id = c.req.param("id");
    const item =
      objectId.test(id) &&
      (await ownerFiles(c.env.FILES, session.user.id).get(id));
    if (!item) return c.body(null, 404);
    c.header("Content-Type", "text/plain; charset=utf-8");
    c.header("Content-Disposition", 'attachment; filename="document.txt"');
    return c.body(item.body);
  });
  app.delete(`${prefix}/:id`, async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    if (!trustedOrigins(c.env).includes(c.req.header("Origin") ?? ""))
      return c.body(null, 403);
    const id = c.req.param("id");
    if (!objectId.test(id)) return c.body(null, 404);
    await ownerFiles(c.env.FILES, session.user.id).remove(id);
    return c.body(null, 204);
  });
}
