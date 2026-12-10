import { itemInput, itemQuery } from "@starter/shared/schemas/dashboard";
import type { StarterApp } from "../../app";
import { readBoundedText } from "../../lib/request-body";
import { getSession, trustedOrigins } from "../auth/auth";
import { enableSessionCors } from "../auth/routes";
import { itemRepository } from "../items/repository";

const prefix = "/api/v1/items";
const pageSize = 10;

export function install(app: StarterApp) {
  enableSessionCors(prefix, ["GET", "POST", "PATCH", "DELETE"]);
  const routes = app.basePath(prefix);

  routes.get("/", async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    const query = itemQuery.safeParse(c.req.query());
    if (!query.success) return c.body(null, 400);
    const { page, ...filters } = query.data;
    const rows = await itemRepository(c.env.DB, session.user.id).list({
      ...filters,
      offset: (page - 1) * pageSize,
      limit: pageSize + 1,
    });
    return c.json({
      items: rows
        .slice(0, pageSize)
        .map(({ id, title, completed }) => ({ id, title, completed })),
      hasNext: rows.length > pageSize,
    });
  });

  routes.on(["POST", "PATCH", "DELETE"], ["/", "/:id"], async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    if (!trustedOrigins(c.env).includes(c.req.header("Origin") ?? ""))
      return c.body(null, 403);
    const repo = itemRepository(c.env.DB, session.user.id);
    const id = c.req.param("id");
    const method = c.req.method;
    if ((method === "POST") === Boolean(id)) return c.body(null, 405);
    if (method === "DELETE" && id)
      return (await repo.remove(id)) ? c.body(null, 204) : c.body(null, 404);
    const text = await readBoundedText(c.req.raw.body, 4096);
    let body: unknown;
    try {
      body = JSON.parse(text ?? "null");
    } catch {
      return c.body(null, 400);
    }
    const parsed = itemInput.safeParse(body);
    if (!parsed.success)
      return c.json(
        {
          error: {
            code: "INVALID_ITEM",
            message: "Provide a title and completion state.",
          },
        },
        400,
      );
    const item = id
      ? await repo.update(id, parsed.data)
      : await repo.create(parsed.data);
    if (!item) return c.body(null, 404);
    const { title, completed } = item;
    return c.json({ id: item.id, title, completed }, id ? 200 : 201);
  });
}
