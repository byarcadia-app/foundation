import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vite-plus/test";

import {
  type BackupFile,
  type BackupState,
  createBackup,
  DEFAULT_BACKUP_STATE,
} from "#src/index.ts";
import { copyRows, TestConnection } from "#test/test-connection.ts";

// Both copies were written by the module this Package was extracted from, at its commit 10b8f2b,
// through its own `save`: the older with `emptyTables: ["drafts"]` and a `leaveOut` that deletes
// the items with a `deleted_at`, the newer whole, as the open WAL file serializes.
const FIXTURE = join(import.meta.dirname, "../../test/fixture");
const EMPTIED = "/backup_1798819356466_myd6lmiahwmddcp6_1769904000000.db";
const WHOLE = "/backup_1798819373330_myd6lziql0xfr29x_1769904000000.db";

function setUp() {
  const connection = new TestConnection();
  connection.raw.exec(`
    CREATE TABLE "__drizzle_migrations" (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric);
    INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES ('a1', 1767225600000), ('b2', 1769904000000);
    CREATE TABLE lists (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL);
    INSERT INTO lists (name) VALUES ('a list of this install');
  `);
  const named = new Map<string, TestConnection>();
  let state: BackupState = DEFAULT_BACKUP_STATE;
  const backup = createBackup({
    connection,
    sqlite: {
      openDatabaseAsync: async (name) => {
        const database = named.get(name) ?? new TestConnection();
        named.set(name, database);
        return database;
      },
      deleteDatabaseAsync: async (name) => {
        named.delete(name);
      },
      deserializeDatabaseAsync: async (bytes) => {
        const database = new TestConnection();
        database.raw.deserialize(bytes);
        return database;
      },
      backupDatabaseSync: ({ sourceDatabase, destDatabase }) =>
        copyRows(sourceDatabase, destDatabase),
    },
    cloud: {
      isCloudAvailable: async () => true,
      readdir: async () => readdirSync(FIXTURE),
      readFile: async (path) => new Uint8Array(readFileSync(join(FIXTURE, path))),
      writeFile: () => Promise.reject(new Error("the fixture is read, never written")),
      unlink: () => Promise.reject(new Error("the fixture is read, never deleted")),
    },
    migrations: { journal: { entries: [{ when: 1767225600000 }, { when: 1769904000000 }] } },
    storage: {
      read: () => state,
      write: (next) => {
        state = next;
      },
    },
    appState: { addEventListener: () => ({ remove: () => {} }) },
    onRestored: () => {},
    onError: (cause) => {
      throw cause;
    },
  });
  const column = (source: string) =>
    connection.raw
      .prepare(source)
      .all()
      .map((row) => Object.values(row)[0]);
  return { backup, column };
}

async function found(backup: ReturnType<typeof setUp>["backup"]): Promise<BackupFile[]> {
  const result = await backup.find();
  return result.kind === "found" ? result.backups : [];
}

it("lists the copies the source wrote, by their names alone", async () => {
  const { backup } = setUp();

  expect(await found(backup)).toEqual([
    {
      path: WHOLE,
      createdAt: 1798819373330,
      installId: "myd6lziql0xfr29x",
      schemaVersion: 1769904000000,
    },
    {
      path: EMPTIED,
      createdAt: 1798819356466,
      installId: "myd6lmiahwmddcp6",
      schemaVersion: 1769904000000,
    },
  ]);
});

it("brings back a copy the source wrote without the rows it left out", async () => {
  const { backup, column } = setUp();
  const copy = (await found(backup)).find(({ path }) => path === EMPTIED);
  if (copy === undefined) {
    throw new Error("the fixture is missing");
  }

  expect(await backup.restore(copy, backup.changeCount())).toEqual({ kind: "restored" });
  expect(column("SELECT name FROM lists ORDER BY id")).toEqual(["Groceries", "Books"]);
  expect(column("SELECT body FROM items ORDER BY id")).toEqual(["bread", "milk", "a novel"]);
  expect(column("SELECT body FROM drafts")).toEqual([]);
  expect(column("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL")).toEqual(
    ["items_list"],
  );
});

it("brings back a whole copy the source wrote from a WAL file", async () => {
  const { backup, column } = setUp();
  const copy = (await found(backup)).find(({ path }) => path === WHOLE);
  if (copy === undefined) {
    throw new Error("the fixture is missing");
  }

  expect(await backup.restore(copy, backup.changeCount())).toEqual({ kind: "restored" });
  expect(column("SELECT body FROM items ORDER BY id")).toEqual([
    "bread",
    "milk",
    "a novel",
    "gone but can come back",
  ]);
  expect(column("SELECT body FROM drafts")).toEqual(["stays on the device"]);
  expect(await backup.undoRestore()).toEqual({ kind: "restored" });
  expect(column("SELECT name FROM lists")).toEqual(["a list of this install"]);
});
