import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

import { readMigrationFiles } from "drizzle-orm/migrator";

export * as schema from "./schema.ts";
export { items, lists } from "./schema.ts";

/** The folder drizzle-kit generated from `schema.ts`, as an app's tests pass it. */
export const migrationsFolder: string = join(import.meta.dirname, "migrations");

/** A file of 40 KiB that SQLite opens and then finds to be no database. */
export const BROKEN_FILE: Uint8Array = new Uint8Array(40_960).fill(0xa7);

/** What drizzle-kit 0.31.11 writes when `lists.name` gains a default: SQLite recreates the table. */
export const RECREATE_LISTS: string = [
  "PRAGMA foreign_keys=OFF;",
  "CREATE TABLE `__new_lists` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL, `name` text DEFAULT 'List' NOT NULL);",
  'INSERT INTO `__new_lists`("id", "name") SELECT "id", "name" FROM `lists`;',
  "DROP TABLE `lists`;",
  "ALTER TABLE `__new_lists` RENAME TO `lists`;",
  "PRAGMA foreign_keys=ON;",
].join("--> statement-breakpoint\n");

/** Runs every statement of the fixture's migrations on a raw connection, in order. */
export function applyMigrations(sqlite: DatabaseSync): void {
  for (const migration of readMigrationFiles({ migrationsFolder })) {
    for (const statement of migration.sql) {
      sqlite.exec(statement);
    }
  }
}
