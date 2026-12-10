import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const items = sqliteTable(
  "items",
  {
    id: text().primaryKey(),
    ownerId: text("owner_id").notNull(),
    title: text().notNull(),
    completed: integer({ mode: "boolean" }).notNull().default(false),
  },
  (table) => [index("items_owner_id_idx").on(table.ownerId)],
);
