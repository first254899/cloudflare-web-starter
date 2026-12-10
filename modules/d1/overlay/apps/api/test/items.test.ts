import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vitest";
import migration from "../drizzle/migrations/0000_items.sql?raw";
import { itemRepository } from "../src/features/items/repository";

beforeEach(async () => {
  await env.DB.batch(
    migration
      .split("--> statement-breakpoint")
      .map((sql) => env.DB.prepare(sql.trim())),
  );
});

it("runs the checked-in migration and scopes writes to an owner", async () => {
  const alice = itemRepository(env.DB, "alice");
  const bob = itemRepository(env.DB, "bob");
  const item = await alice.create({ title: "Owned item" });
  expect(await bob.update(item.id, { title: "Wrong owner" })).toBeUndefined();
  expect(
    await alice.list({
      search: "Owned",
      status: "open",
      sort: "asc",
      limit: 10,
      offset: 0,
    }),
  ).toEqual([item]);
  expect(
    await alice.list({
      search: "%",
      status: "all",
      sort: "asc",
      limit: 10,
      offset: 0,
    }),
  ).toEqual([]);
  expect(await alice.remove(item.id)).toEqual({ id: item.id });
});
