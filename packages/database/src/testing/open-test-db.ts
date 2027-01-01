import { DatabaseSync, type DatabaseSyncOptions } from "node:sqlite";

import { drizzle } from "drizzle-orm/durable-sqlite";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";

import type { Db } from "#src/database/db.ts";
import { FOREIGN_KEYS_ON } from "#src/database/pragmas.ts";
import {
  migrateWithForeignKeysOff,
  reportOfCheck,
  type Migrations,
} from "#src/migration-gate/run-migrations.ts";

import { durableStorage } from "./durable-storage.ts";

export type TestDb<TSchema extends Record<string, unknown>> = {
  /** The Drizzle database, typed as the app's query functions take it. */
  db: Db<TSchema>;
  /** The raw connection, for SQL a test runs past Drizzle. */
  sqlite: DatabaseSync;
};

export type OlderTestDb<TSchema extends Record<string, unknown>> = TestDb<TSchema> & {
  /**
   * Runs the migrations the database lacks as `MigrationGate` runs them on the device. It rejects
   * with what the gate reports as `"migrate"`: a migration that failed, which rolls back, or a
   * foreign key the migrations broke, whose rows stay.
   */
  migrate: () => Promise<void>;
};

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

/** An in-memory database with no table, with foreign keys on as on the device. */
function openEmptyDb<TSchema extends Record<string, unknown>>(
  schema: TSchema,
  options: DatabaseSyncOptions = {},
) {
  const sqlite = new DatabaseSync(":memory:", options);
  sqlite.exec(FOREIGN_KEYS_ON);

  return { db: drizzle(durableStorage(sqlite), { schema }), sqlite };
}

/**
 * A fresh in-memory database at the app's latest migration, with foreign keys on as on the device.
 * It reads the journal and the `.sql` files drizzle-kit writes into `migrationsFolder`.
 */
export async function openTestDb<TSchema extends Record<string, unknown>>(
  schema: TSchema,
  migrationsFolder: string,
): Promise<TestDb<TSchema>> {
  const { db, sqlite } = openEmptyDb(schema);
  await migrate(db, readMigrations(migrationsFolder));

  return { db, sqlite };
}

/**
 * A fresh in-memory database as the first `applied` migrations of the folder left it, for a test of
 * a later one: write the old rows through `sqlite`, as `schema` names the latest columns, then call
 * `migrate`.
 */
export async function openOlderTestDb<TSchema extends Record<string, unknown>>(
  schema: TSchema,
  migrationsFolder: string,
  { applied }: { applied: number },
): Promise<OlderTestDb<TSchema>> {
  const { journal, migrations } = readMigrations(migrationsFolder);
  const { length } = journal.entries;
  // A count past the last one would open the latest, and the test would run no migration.
  if (!Number.isInteger(applied) || applied < 0 || applied > length) {
    throw new RangeError(
      `\`applied\` is ${applied}, and the folder holds ${length}: pass 0 to ${length}`,
    );
  }
  // expo-sqlite reads a double-quoted name no column has as text, where `node:sqlite` refuses it.
  // drizzle-kit quotes that way as it copies a table, so the copy must go as it does on the device.
  const { db, sqlite } = openEmptyDb(schema, { enableDoubleQuotedStringLiterals: true });

  const runFirst = async (end: number): Promise<void> => {
    const entries = journal.entries.slice(0, end);
    const check = await migrateWithForeignKeysOff(db, { journal: { entries }, migrations });
    const report = reportOfCheck(check);
    if (report !== undefined) {
      throw report;
    }
  };
  await runFirst(applied);

  return { db, sqlite, migrate: () => runFirst(length) };
}
