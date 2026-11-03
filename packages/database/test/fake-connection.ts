import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { SQLInputValue, SQLOutputValue } from "node:sqlite";

import type { SQLiteDatabase } from "expo-sqlite";
import { onTestFinished } from "vite-plus/test";

type Row = Record<string, SQLOutputValue>;

/** What Drizzle's expo-sqlite driver and the Package call on the connection. */
type ConnectionCalls = Pick<SQLiteDatabase, "execSync"> & {
  prepareSync: (source: string) => {
    executeSync: (params: SQLInputValue[]) => {
      changes: number;
      lastInsertRowId: number;
      getAllSync: () => Row[];
      getFirstSync: () => Row | null;
    };
    executeForRawResultSync: (params: SQLInputValue[]) => { getAllSync: () => SQLOutputValue[][] };
  };
};

/**
 * The app's `openDatabaseSync` connection over a node:sqlite file, with SQLite's own defaults:
 * foreign keys off and the rollback journal, as expo-sqlite opens a file. The test removes it.
 */
export function createFakeConnection() {
  const folder = mkdtempSync(join(tmpdir(), "database-"));
  const sqlite = new DatabaseSync(join(folder, "app.db"), { enableForeignKeyConstraints: false });
  onTestFinished(() => {
    sqlite.close();
    rmSync(folder, { recursive: true });
  });

  const calls: ConnectionCalls = {
    execSync: (source) => {
      sqlite.exec(source);
    },
    prepareSync: (source) => {
      const statement = sqlite.prepare(source);
      return {
        executeSync: (params) => {
          if (statement.columns().length === 0) {
            const { changes, lastInsertRowid } = statement.run(...params);
            return {
              changes: Number(changes),
              lastInsertRowId: Number(lastInsertRowid),
              getAllSync: () => [],
              getFirstSync: () => null,
            };
          }
          const rows = statement.all(...params);
          return {
            changes: 0,
            lastInsertRowId: 0,
            getAllSync: () => rows,
            getFirstSync: () => rows[0] ?? null,
          };
        },
        executeForRawResultSync: (params) => {
          statement.setReturnArrays(true);
          // Each row is an array now, which node:sqlite still types as a record.
          const rows = statement.all(...params).map((row) => Object.values(row));
          return { getAllSync: () => rows };
        },
      };
    },
  };

  // SAFETY: Drizzle's expo-sqlite driver and the Package call only `ConnectionCalls`; the rest of
  // `SQLiteDatabase` needs the native module, and its statements carry private fields.
  const connection = calls as SQLiteDatabase;

  return { connection, sqlite };
}
