import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

import { readMigrationFiles } from "drizzle-orm/migrator";

export * as schema from "./schema.ts";
export { items, lists } from "./schema.ts";

/** The folder drizzle-kit generated from `schema.ts`, as an app's tests pass it. */
export const migrationsFolder: string = join(import.meta.dirname, "migrations");

/** Runs every statement of the fixture's migrations on a raw connection, in order. */
export function applyMigrations(sqlite: DatabaseSync): void {
  for (const migration of readMigrationFiles({ migrationsFolder })) {
    for (const statement of migration.sql) {
      sqlite.exec(statement);
    }
  }
}
