import { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import {
  createTableRelationsHelpers,
  extractTablesRelationalConfig,
  type ExtractTablesWithRelations,
} from "drizzle-orm/relations";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core/dialect";

import { FreeingSession, type Connection } from "./freeing-session.ts";
import { FOREIGN_KEYS_ON, JOURNAL_MODE_WAL } from "./pragmas.ts";

/**
 * Turns on the app connection's pragmas and returns the Drizzle database over it, which frees the
 * statement of each query once it has run. The app opens the connection and keeps it.
 */
export function createDatabase<TSchema extends Record<string, unknown>>(
  connection: Connection,
  schema: TSchema,
): ExpoSQLiteDatabase<TSchema> & { $client: Connection } {
  connection.execSync(FOREIGN_KEYS_ON);
  connection.execSync(JOURNAL_MODE_WAL);

  // What Drizzle's own `drizzle(connection, { schema })` builds, over a session that frees.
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
    $client: connection,
  });
}
