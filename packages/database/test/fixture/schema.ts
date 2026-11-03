import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** An app's two tables: a list owns its items, and deleting it deletes them. */
export const lists = sqliteTable("lists", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
});

export const items = sqliteTable("items", {
  id: integer().primaryKey({ autoIncrement: true }),
  listId: integer("list_id")
    .notNull()
    .references(() => lists.id, { onDelete: "cascade" }),
  title: text().notNull(),
  // The second migration's column: a test that reads it sees the latest migration ran.
  done: integer({ mode: "boolean" }).notNull().default(false),
});
