import { sql } from "drizzle-orm";

import { brokenForeignKeys } from "#src/database/broken-foreign-keys.ts";
import type { Db } from "#src/database/db.ts";
import { EMPTY_THE_WAL, FOREIGN_KEYS_OFF, FOREIGN_KEYS_ON } from "#src/database/pragmas.ts";
import { MIGRATIONS_TABLE } from "#src/migration-gate/migrations-table.ts";

export type WipeOptions<TSchema extends Record<string, unknown>> = {
  /**
   * Writes the app's default rows in the wipe's transaction. It returns `undefined`, not `void`, so
   * an async one, whose writes would land after the commit, fails the type check.
   */
  reseed?: (tx: Db<TSchema>) => undefined;
};

/**
 * Every table with rows of the app or of the person, SQLite's own counters and statistics included.
 * A virtual table comes last, once the triggers of the tables it indexes have run.
 */
function tablesToEmpty<TSchema extends Record<string, unknown>>(db: Db<TSchema>): string[] {
  return db
    .values<[name: string]>(
      sql`SELECT name FROM pragma_table_list
          WHERE schema = 'main' AND type IN ('table', 'virtual')
            AND name NOT IN ('sqlite_schema', ${MIGRATIONS_TABLE})
          ORDER BY type = 'virtual'`,
    )
    .map(([name]) => name);
}

/** How often the tables are emptied before one that fills again fails the wipe. */
const MAX_PASSES = 10;

/** Empties the tables again while one holds rows: a trigger may copy a deleted row into another. */
function emptyTables<TSchema extends Record<string, unknown>>(tx: Db<TSchema>): void {
  const tables = tablesToEmpty(tx);
  let left = tables;
  for (let pass = 0; pass < MAX_PASSES && left.length > 0; pass += 1) {
    for (const table of left) {
      tx.run(sql`DELETE FROM ${sql.identifier(table)}`);
    }
    left = tables.filter(
      (table) => tx.values(sql`SELECT 1 FROM ${sql.identifier(table)} LIMIT 1`).length > 0,
    );
  }
  if (left.length > 0) {
    throw new Error(`A trigger keeps rows in ${left.join(", ")}, so nothing is deleted.`);
  }
}

/**
 * Deletes every row but the applied migrations, and its bytes from the file and its log; the words
 * of a full-text index need a rebuild in `reseed`. A throw before the commit keeps every row; after
 * a later one the rows are gone, and it can run again.
 */
export function wipeDatabase<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  { reseed }: WipeOptions<TSchema> = {},
): void {
  // Off, no table has to go before another, and a key that restricts a delete refuses none.
  db.run(FOREIGN_KEYS_OFF);
  try {
    db.transaction((tx) => {
      emptyTables(tx);
      if (reseed !== undefined) {
        reseed(tx);
        // With foreign keys off, SQLite took a default row that names no other.
        const brokenKeys = brokenForeignKeys(tx);
        if (brokenKeys.length > 0) {
          throw new Error(
            `\`reseed\` wrote rows whose foreign key names no row: ${brokenKeys.join(", ")}`,
          );
        }
      }
    });
  } finally {
    db.run(FOREIGN_KEYS_ON);
  }

  // A delete only marks its pages as free: this writes the file anew, without them.
  db.run("VACUUM");
  const [checkpoint] = db.values(EMPTY_THE_WAL);
  if (checkpoint?.[0] !== 0) {
    throw new Error("The rows are deleted, but another connection keeps their text on the disk.");
  }
}
