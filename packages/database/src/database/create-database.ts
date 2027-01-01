import { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import {
  createTableRelationsHelpers,
  extractTablesRelationalConfig,
  type ExtractTablesWithRelations,
} from "drizzle-orm/relations";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core/dialect";

import { refusingConnection, setOpenFailure } from "./failed-open.ts";
import { FreeingSession, type Connection } from "./freeing-session.ts";
import { refuseOrphanedWal, type FileSize } from "./orphaned-wal.ts";
import { FOREIGN_KEYS_ON, JOURNAL_MODE_WAL } from "./pragmas.ts";
import { toError } from "./to-error.ts";

/** The second pragma is the first statement that reads the file, so a broken one throws there. */
function turnOnPragmas(connection: Connection): void {
  connection.execSync(FOREIGN_KEYS_ON);
  connection.execSync(JOURNAL_MODE_WAL);
}

/**
 * What Drizzle's own `drizzle(connection, { schema })` builds, over a session that frees. `client`
 * is the connection the app reads from it, where that is not the one the queries run on.
 */
function overConnection<TSchema extends Record<string, unknown>>(
  connection: Connection,
  schema: TSchema,
  client: Connection = connection,
): ExpoSQLiteDatabase<TSchema> & { $client: Connection } {
  const { tables, tableNamesMap } = extractTablesRelationalConfig<
    ExtractTablesWithRelations<TSchema>
  >(schema, createTableRelationsHelpers);
  const relational = { fullSchema: schema, schema: tables, tableNamesMap };
  const dialect = new SQLiteSyncDialect();
  const session = new FreeingSession<TSchema, ExtractTablesWithRelations<TSchema>>(
    connection,
    dialect,
    relational,
  );

  return Object.assign(new ExpoSQLiteDatabase<TSchema>("sync", dialect, session, relational), {
    $client: client,
  });
}

export type CreateDatabaseOptions = {
  /**
   * Reads the size of the database's files before anything opens them. With it, a WAL whose main file
   * is gone or empty is a file that does not open; without it, SQLite deletes that WAL.
   */
  fileSize?: FileSize;
};

/**
 * Turns on the app connection's pragmas and returns the Drizzle database over it, which frees the
 * statement of each query once it has run. Given a function that opens the connection, it never
 * throws for a file that does not open: `MigrationGate` reports it, and each query throws it.
 */
export function createDatabase<TSchema extends Record<string, unknown>>(
  connectionOrOpen: Connection | (() => Connection),
  schema: TSchema,
  { fileSize }: CreateDatabaseOptions = {},
): ExpoSQLiteDatabase<TSchema> & { $client: Connection } {
  if ("execSync" in connectionOrOpen) {
    refuseOrphanedWal(fileSize);
    turnOnPragmas(connectionOrOpen);
    return overConnection(connectionOrOpen, schema);
  }

  let opened: Connection | undefined;
  try {
    refuseOrphanedWal(fileSize);
    opened = connectionOrOpen();
    turnOnPragmas(opened);
    return overConnection(opened, schema);
  } catch (cause) {
    const error = toError(cause);
    const refusing = refusingConnection(error);
    // The connection stays open, and reachable: closing it writes its log into the broken file.
    const db = overConnection(refusing, schema, opened ?? refusing);
    setOpenFailure(db, error);

    return db;
  }
}
