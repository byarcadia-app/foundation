import * as z from "zod/mini";

import type { BackupConnection } from "#src/backup/options.ts";

import { MIGRATIONS_TABLE } from "./database-file.ts";
import { quote } from "./quote.ts";

const tableRows = z.array(z.object({ schema: z.string(), name: z.string(), type: z.string() }));

/** Whether no table of the app holds a row, but those of `emptyTables`, whose rows no copy takes. */
export async function hasNoRow(
  connection: BackupConnection,
  emptyTables: readonly string[],
): Promise<boolean> {
  // The statement, never `SELECT … FROM pragma_table_list`: SQLite 3.53 crashes the app on that one
  // over a connection that was deserialized.
  const listed = tableRows.parse(await connection.getAllAsync("PRAGMA table_list"));
  // A `shadow` table is one that a full-text table, itself `virtual`, fills on its own.
  const tables = listed.filter(
    ({ schema, name, type }) =>
      schema === "main" &&
      (type === "table" || type === "virtual") &&
      !name.startsWith("sqlite_") &&
      name !== MIGRATIONS_TABLE &&
      !emptyTables.includes(name),
  );
  return tables.every(
    ({ name }) => connection.getFirstSync(`SELECT 1 FROM ${quote(name)} LIMIT 1`) === null,
  );
}
