import { DatabaseSync } from "node:sqlite";

import { drizzle } from "drizzle-orm/durable-sqlite";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";

import type { Db } from "#src/database/db.ts";
import { FOREIGN_KEYS_ON } from "#src/database/pragmas.ts";

import { durableStorage } from "./durable-storage.ts";

export type TestDb<TSchema extends Record<string, unknown>> = {
  /** The Drizzle database, typed as the app's query functions take it. */
  db: Db<TSchema>;
  /** The raw connection, for SQL a test runs past Drizzle. */
  sqlite: DatabaseSync;
};

type Migrations = Parameters<typeof migrate>[1];

/** The folder as Drizzle's own reader finds it, in the shape drizzle-kit's Expo driver bundles. */
function readMigrations(migrationsFolder: string): Migrations {
  const migrations = readMigrationFiles({ migrationsFolder });

  return {
    journal: {
      entries: migrations.map((migration, idx) => ({
        idx,
        when: migration.folderMillis,
        tag: String(idx),
        breakpoints: migration.bps,
      })),
    },
    migrations: Object.fromEntries(
      migrations.map((migration, idx) => [
        `m${String(idx).padStart(4, "0")}`,
        migration.sql.join("--> statement-breakpoint"),
      ]),
    ),
  };
}

/**
 * A fresh in-memory database at the app's latest migration, with foreign keys on as on the device.
 * It reads the journal and the `.sql` files drizzle-kit writes into `migrationsFolder`.
 */
export async function openTestDb<TSchema extends Record<string, unknown>>(
  schema: TSchema,
  migrationsFolder: string,
): Promise<TestDb<TSchema>> {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(FOREIGN_KEYS_ON);

  const db = drizzle(durableStorage(sqlite), { schema });
  await migrate(db, readMigrations(migrationsFolder));

  return { db, sqlite };
}
