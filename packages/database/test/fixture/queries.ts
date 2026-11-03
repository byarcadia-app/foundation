import { asc, eq } from "drizzle-orm";

import type { Db } from "#src/index.ts";

import { items } from "./schema.ts";
import type * as schema from "./schema.ts";

/** An app's query functions: the database comes first, and a transaction passes for it. */
export function addItem(db: Db<typeof schema>, listId: number, title: string): void {
  db.insert(items).values({ listId, title }).run();
}

export function titlesOf(db: Db<typeof schema>, listId: number): string[] {
  return db
    .select({ title: items.title })
    .from(items)
    .where(eq(items.listId, listId))
    .orderBy(asc(items.id))
    .all()
    .map((item) => item.title);
}
