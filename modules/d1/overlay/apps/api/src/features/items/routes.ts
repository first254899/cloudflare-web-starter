import type { StarterApp } from "../../app";
import { itemRepository } from "./repository";

export function install(app: StarterApp) {
  app.get("/api/v1/sample-items", async (c) =>
    c.json(
      await itemRepository(c.env.DB, "starter-demo").list({
        search: "",
        status: "all",
        sort: "asc",
        limit: 10,
        offset: 0,
      }),
    ),
  );
}
