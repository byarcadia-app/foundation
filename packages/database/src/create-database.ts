import { drizzle } from "drizzle-orm/expo-sqlite/driver";
import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";

import { FOREIGN_KEYS_ON, JOURNAL_MODE_WAL } from "#src/pragmas.ts";

/** The connection the app opens once with expo-sqlite's `openDatabaseSync`. */
type Connection = Parameters<typeof drizzle>[0];

/**
 * Turns on the app connection's pragmas and returns the Drizzle database over it. The app opens
 * the connection and keeps it; this never opens one.
 */
export function createDatabase<TSchema extends Record<string, unknown>>(
  connection: Connection,
  schema: TSchema,
): ExpoSQLiteDatabase<TSchema> & { $client: Connection } {
  connection.execSync(FOREIGN_KEYS_ON);
  connection.execSync(JOURNAL_MODE_WAL);

  return drizzle(connection, { schema });
}
