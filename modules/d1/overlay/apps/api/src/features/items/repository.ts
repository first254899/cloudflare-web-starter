import { and, asc, desc, eq, like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { items } from "../../db/items.schema";

type ItemInput = Pick<typeof items.$inferInsert, "title" | "completed">;

export function itemRepository(binding: D1Database, ownerId: string) {
  const db = drizzle(binding);
  const owned = eq(items.ownerId, ownerId);
  return {
    list(options: {
      search: string;
      status: "all" | "open" | "done";
      sort: "asc" | "desc";
      limit: number;
      offset: number;
    }) {
      const search = options.search.replaceAll(/[\\%_]/g, "\\$&");
      const filter = and(
        owned,
        search
          ? sql`${like(items.title, `%${search}%`)} ESCAPE char(92)`
          : undefined,
        options.status === "all"
          ? undefined
          : eq(items.completed, options.status === "done"),
      );
      return db
        .select()
        .from(items)
        .where(filter)
        .orderBy(
          options.sort === "asc" ? asc(items.title) : desc(items.title),
          asc(items.id),
        )
        .limit(options.limit)
        .offset(options.offset)
        .all();
    },
    async create(input: ItemInput) {
      const [item] = await db
        .insert(items)
        .values({ ...input, id: crypto.randomUUID(), ownerId })
        .returning();
      return item;
    },
    async update(id: string, input: ItemInput) {
      const [item] = await db
        .update(items)
        .set(input)
        .where(and(owned, eq(items.id, id)))
        .returning();
      return item;
    },
    async remove(id: string) {
      const [item] = await db
        .delete(items)
        .where(and(owned, eq(items.id, id)))
        .returning({ id: items.id });
      return item;
    },
  };
}
