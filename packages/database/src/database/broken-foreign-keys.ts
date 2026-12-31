import type { Db } from "./db.ts";

/**
 * The foreign keys whose rows name no row, with a count each. It throws for a key SQLite cannot
 * follow.
 */
export function brokenForeignKeys<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
): string[] {
  const counts = new Map<string, number>();
  for (const [table, , parent] of db.values("PRAGMA foreign_key_check")) {
    const key = `${String(table)} → ${String(parent)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts].map(([key, count]) => `${key} (${count} ${count === 1 ? "row" : "rows"})`);
}
