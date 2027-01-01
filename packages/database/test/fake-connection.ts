import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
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
    finalizeSync: () => void;
  };
};

/** The folder the app's database lies in, with `files` in it by name. The test removes it. */
export function createDatabaseFolder(files: Record<string, Uint8Array>) {
  const folder = mkdtempSync(join(tmpdir(), "database-"));
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(folder, name), content);
  }

  return {
    folder,
    /** What the `size` of expo-file-system's `File` reads: 0 for a file that is not there. */
    fileSize: (suffix: string) =>
      statSync(join(folder, `app.db${suffix}`), { throwIfNoEntry: false })?.size ?? 0,
  };
}

/** A fake connection over a folder of its own, where `files` lie first. */
export function createFakeConnection(files: Record<string, Uint8Array> = {}) {
  const { folder } = createDatabaseFolder(files);

  return { ...openFakeConnection(folder), folder };
}

/**
 * The app's `openDatabaseSync` connection over a node:sqlite file, with SQLite's own defaults:
 * foreign keys off and the rollback journal, as expo-sqlite opens a file. The file is `app.db`.
 */
export function openFakeConnection(folder: string) {
  const sqlite = new DatabaseSync(join(folder, "app.db"), { enableForeignKeyConstraints: false });
  onTestFinished(() => {
    sqlite.close();
  });

  /** What `prepareSync` made and `finalizeSync` has not freed. */
  const live = new Set<object>();

  const calls: ConnectionCalls = {
    execSync: (source) => {
      sqlite.exec(source);
    },
    prepareSync: (source) => {
      const statement = sqlite.prepare(source);
      const handle = {};
      live.add(handle);
      let hasFailed = false;
      /** Runs as the native statement does: a freed one refuses, and a failure waits for the finalize. */
      const run = <Result>(execute: () => Result): Result => {
        if (!live.has(handle)) {
          throw new Error("Access to closed resource");
        }
        hasFailed = true;
        const result = execute();
        hasFailed = false;
        return result;
      };
      return {
        finalizeSync: () => {
          if (!live.delete(handle)) {
            throw new Error("Access to closed resource");
          }
          if (hasFailed) {
            throw new Error("The finalize repeats the failure of the run");
          }
        },
        executeSync: (params) =>
          run(() => {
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
          }),
        executeForRawResultSync: (params) =>
          run(() => {
            statement.setReturnArrays(true);
            // Each row is an array now, which node:sqlite still types as a record.
            const rows = statement.all(...params).map((row) => Object.values(row));
            return { getAllSync: () => rows };
          }),
      };
    },
  };

  // SAFETY: Drizzle's expo-sqlite driver and the Package call only `ConnectionCalls`; the rest of
  // `SQLiteDatabase` needs the native module, and its statements carry private fields.
  const connection = calls as SQLiteDatabase;

  return { connection, sqlite, liveStatements: () => live.size };
}
