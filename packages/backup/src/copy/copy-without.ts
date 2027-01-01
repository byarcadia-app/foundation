import * as z from "zod/mini";

import type { BackupConnection, BackupOptions } from "#src/backup/options.ts";

const schemaRows = z.array(z.object({ type: z.string(), name: z.string(), sql: z.string() }));

const quote = (name: string): string => `"${name.replaceAll('"', '""')}"`;

/**
 * Fills an empty database with every table and index of the file at `path`, and every row but those
 * of `emptyTables`, whose rows are never read: the cost follows the size of the copy, not the file.
 * What `leaveOut` then deletes is gone with its bytes.
 */
export async function copyWithout<Database extends BackupConnection>(
  target: Database,
  path: string,
  {
    emptyTables,
    leaveOut,
  }: { emptyTables: readonly string[]; leaveOut: BackupOptions<Database>["leaveOut"] },
): Promise<void> {
  await target.runAsync("ATTACH DATABASE ? AS app", [path]);
  // One transaction, so a write of the app in the middle never reaches half of the copy.
  await target.execAsync("PRAGMA foreign_keys = OFF; BEGIN");
  const schema = schemaRows.parse(
    await target.getAllAsync(
      "SELECT type, name, sql FROM app.sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'",
    ),
  );
  const tables = schema.filter(({ type }) => type === "table");
  for (const { name, sql } of tables) {
    await target.execAsync(sql);
    if (!emptyTables.includes(name)) {
      await target.execAsync(`INSERT INTO main.${quote(name)} SELECT * FROM app.${quote(name)}`);
    }
  }
  for (const { sql } of schema.filter(({ type }) => type !== "table")) {
    await target.execAsync(sql);
  }
  await target.execAsync("COMMIT; DETACH DATABASE app");
  if (leaveOut !== undefined) {
    await leaveOut(target);
    // SQLite keeps the bytes of a deleted row in its page, which the copy would hold.
    await target.execAsync("VACUUM");
  }
}
