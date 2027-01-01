import * as z from "zod/mini";

import type { BackupConnection, BackupSQLiteModule } from "#src/backup/options.ts";

const headerRow = z.object({ user_version: z.number() });

/** The largest number SQLite keeps in the header of a file. */
const ID_LIMIT = 2 ** 31;

/** Tells one replacement from every other, in the `user_version` SQLite leaves to the app. */
export function newReplacementId(): number {
  return 1 + Math.floor(Math.random() * (ID_LIMIT - 1));
}

export function replacementIdOf(connection: BackupConnection): number {
  return headerRow.parse(connection.getFirstSync("PRAGMA user_version")).user_version;
}

/**
 * Replaces all that `to` holds with what `from` holds, or throws and leaves `to` as it was. The id
 * travels with the rows: expo-sqlite also returns with no error when SQLite was locked and copied
 * nothing.
 */
export function replaceRows<Database extends BackupConnection>(
  sqlite: Pick<BackupSQLiteModule<Database>, "backupDatabaseSync">,
  { from, to, id }: { from: Database; to: Database; id: number },
): void {
  from.execSync(`PRAGMA user_version = ${id}`);
  sqlite.backupDatabaseSync({ sourceDatabase: from, destDatabase: to });

  if (replacementIdOf(to) !== id) {
    throw new Error("SQLite copied nothing");
  }
}
