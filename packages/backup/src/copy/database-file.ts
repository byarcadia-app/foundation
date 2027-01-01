import * as z from "zod/mini";

import type { BackupConnection } from "#src/backup/options.ts";

/** Where Drizzle notes each migration the database ran. */
export const MIGRATIONS_TABLE = "__drizzle_migrations";

const versionRow = z.object({ version: z.nullable(z.number()) });
const checkRow = z.object({ quick_check: z.string() });
const changesRow = z.object({ changes: z.number() });

/** `SQLite format 3` and a zero byte, which open every SQLite file. */
const MAGIC = [83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51, 0];
const HEADER_LENGTH = 100;
/** The read and write versions of the file format: 2 for WAL, 1 for a rollback journal. */
const FORMAT_VERSION_BYTES = [18, 19];

export function isDatabaseFile(bytes: Uint8Array): boolean {
  return bytes.length >= HEADER_LENGTH && MAGIC.every((byte, index) => bytes[index] === byte);
}

/** A copy that opens in memory, where SQLite refuses a file marked as WAL. */
export function withoutWal(bytes: Uint8Array): Uint8Array {
  const copy = new Uint8Array(bytes);
  for (const index of FORMAT_VERSION_BYTES) {
    copy[index] = 1;
  }
  return copy;
}

/** The `when` of the last migration the database ran, or `null` when it ran none. */
export function schemaVersionOf(connection: BackupConnection): number | null {
  const row = connection.getFirstSync(`SELECT max(created_at) AS version FROM ${MIGRATIONS_TABLE}`);
  return versionRow.parse(row).version;
}

export function isIntact(connection: BackupConnection): boolean {
  return checkRow.parse(connection.getFirstSync("PRAGMA quick_check(1)")).quick_check === "ok";
}

/**
 * Whether the file opened. SQLite reads a broken one only at the first query, and its tables only at
 * one that needs them, so this asks for those. `database` stands in for a file it could not open
 * with a connection that finds no row.
 */
export function didOpen(connection: BackupConnection): boolean {
  try {
    return connection.getFirstSync("SELECT count(*) AS tables FROM sqlite_master") !== null;
  } catch {
    return false;
  }
}

/** Counts the rows this connection wrote since it opened. */
export function countChanges(connection: BackupConnection): number {
  return changesRow.parse(connection.getFirstSync("SELECT total_changes() AS changes")).changes;
}
