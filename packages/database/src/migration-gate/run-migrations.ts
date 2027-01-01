import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";

import { brokenForeignKeys } from "#src/database/broken-foreign-keys.ts";
import type { Db } from "#src/database/db.ts";
import { FOREIGN_KEYS_OFF, FOREIGN_KEYS_ON } from "#src/database/pragmas.ts";
import { toError } from "#src/database/to-error.ts";

import { MIGRATIONS_TABLE } from "./migrations-table.ts";

/** The object drizzle-kit writes to `migrations.js` under `driver: "expo"`. */
export type Migrations = Parameters<typeof migrate>[1];

/** What the foreign key check found: the keys whose rows name no row, or SQLite's throw. */
export type ForeignKeyCheck = { brokenKeys: string[] } | { failure: Error };

/**
 * Checks every foreign key: the keys whose rows name no row, with a count each, or SQLite's throw
 * for a key it cannot follow. Either one is reported, and the app opens.
 */
function checkForeignKeys<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
): ForeignKeyCheck {
  try {
    return { brokenKeys: brokenForeignKeys(db) };
  } catch (cause) {
    return { failure: toError(cause) };
  }
}

/** What the app hears about the check: SQLite's throw, or the broken keys by name, if anything. */
export function reportOfCheck(check: ForeignKeyCheck): Error | undefined {
  if ("failure" in check) {
    return check.failure;
  }
  const { brokenKeys } = check;

  return brokenKeys.length === 0
    ? undefined
    : new Error(`Rows whose foreign key names no row: ${brokenKeys.join(", ")}`);
}

/** How many migrations the database has applied; none before Drizzle creates its table. */
function countAppliedMigrations<TSchema extends Record<string, unknown>>(db: Db<TSchema>): number {
  const tables = db.values(
    `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '${MIGRATIONS_TABLE}'`,
  );
  if (tables.length === 0) {
    return 0;
  }
  const [row] = db.values(`SELECT count(*) FROM "${MIGRATIONS_TABLE}"`);

  return Number(row?.[0] ?? 0);
}

/**
 * Runs the migrations with foreign keys off. Drizzle's migrator wraps them in one transaction, where
 * the `PRAGMA foreign_keys=OFF` drizzle-kit writes before it recreates a table does nothing, and
 * dropping a parent table would delete, orphan or refuse its children's rows.
 */
export async function migrateWithForeignKeysOff<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  migrations: Migrations,
): Promise<ForeignKeyCheck> {
  db.run(FOREIGN_KEYS_OFF);
  try {
    const appliedBefore = countAppliedMigrations(db);
    // SAFETY: `migrate` calls only the dialect and session every synchronous Drizzle SQLite
    // database carries; its type names the Expo driver alone, which the test database is not.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion, typescript/no-unsafe-class-instance-assignment
    await migrate(db as ExpoSQLiteDatabase<TSchema>, migrations);

    // A violation is reported on the launch that caused it, never again by a launch with nothing new.
    return countAppliedMigrations(db) > appliedBefore ? checkForeignKeys(db) : { brokenKeys: [] };
  } finally {
    db.run(FOREIGN_KEYS_ON);
  }
}
