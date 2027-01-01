import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vite-plus/test";

import { createDatabase, wipeDatabase } from "#src/index.ts";
import {
  createDatabaseFolder,
  createFakeConnection,
  openFakeConnection,
} from "#test/fake-connection.ts";
import { applyMigrations, BROKEN_FILE, lists, schema } from "#test/fixture/index.ts";

/** What an app that was stopped leaves on the disk: its file, and the last row in the WAL alone. */
function filesOfStoppedApp(): { main: Uint8Array; wal: Uint8Array } {
  const { connection, sqlite, folder } = createFakeConnection();
  applyMigrations(sqlite);
  createDatabase(connection, schema).insert(lists).values({ name: "Groceries" }).run();

  return {
    main: readFileSync(join(folder, "app.db")),
    wal: readFileSync(join(folder, "app.db-wal")),
  };
}

/** What `$client` is when `openDatabaseSync` throws. */
const standIn = () =>
  createDatabase(() => {
    throw new Error("unable to open database file");
  }, schema).$client;

describe("createDatabase", () => {
  it("turns on foreign keys and WAL on the app's connection", () => {
    const { connection, sqlite } = createFakeConnection();

    createDatabase(connection, schema);

    expect(sqlite.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
    expect(sqlite.prepare("PRAGMA journal_mode").get()).toEqual({ journal_mode: "wal" });
  });

  it("returns a Drizzle database that reads and writes through that connection", () => {
    const { connection, sqlite } = createFakeConnection();
    applyMigrations(sqlite);

    const db = createDatabase(connection, schema);
    db.insert(lists).values({ name: "Groceries" }).run();

    expect(sqlite.prepare("SELECT name FROM lists").all()).toEqual([{ name: "Groceries" }]);
    expect(db.select().from(lists).all()).toEqual([{ id: 1, name: "Groceries" }]);
  });

  it("opens the connection itself when it takes a function", () => {
    const { connection, sqlite } = createFakeConnection();
    applyMigrations(sqlite);

    const db = createDatabase(() => connection, schema);
    db.insert(lists).values({ name: "Groceries" }).run();

    expect(sqlite.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
    expect(sqlite.prepare("PRAGMA journal_mode").get()).toEqual({ journal_mode: "wal" });
    expect(db.query.lists.findMany().sync()).toEqual([{ id: 1, name: "Groceries" }]);
    expect(db.$client).toBe(connection);
  });

  it("throws at once for a broken file the app opened itself", () => {
    const { connection } = createFakeConnection({ "app.db": BROKEN_FILE });

    expect(() => createDatabase(connection, schema)).toThrow("file is not a database");
  });

  it.each([
    {
      file: "is no database",
      open: () => createFakeConnection({ "app.db": BROKEN_FILE }).connection,
    },
    {
      file: "may not be read",
      open: () => {
        throw new Error("file is not a database, for the app may not read it");
      },
    },
  ])("answers each query with the failure of the open when the file $file", ({ open }) => {
    const db = createDatabase(open, schema);

    expect(() => db.select().from(lists).all()).toThrow("file is not a database");
    expect(() => db.query.lists.findMany().sync()).toThrow("file is not a database");
    expect(() => {
      wipeDatabase(db);
    }).toThrow(
      expect.objectContaining({
        cause: expect.objectContaining({
          message: expect.stringContaining("file is not a database"),
        }),
      }),
    );
  });
});

describe("createDatabase with the size of its files", () => {
  it("opens a file with its WAL, and reads the last row", () => {
    const { main, wal } = filesOfStoppedApp();
    const { folder, fileSize } = createDatabaseFolder({ "app.db": main, "app.db-wal": wal });

    const db = createDatabase(() => openFakeConnection(folder).connection, schema, { fileSize });

    expect(db.select().from(lists).all()).toEqual([{ id: 1, name: "Groceries" }]);
  });

  it.each([
    { start: "the first launch, with no file yet", files: {} },
    { start: "an empty WAL, which holds no row", files: { "app.db-wal": new Uint8Array() } },
  ])("opens a new database on $start", ({ files }) => {
    const { folder, fileSize } = createDatabaseFolder(files);

    const db = createDatabase(() => openFakeConnection(folder).connection, schema, { fileSize });

    expect(db.values("PRAGMA journal_mode")).toEqual([["wal"]]);
  });

  it("throws for a WAL without its file when the app has opened the connection, and keeps the WAL", () => {
    const { wal } = filesOfStoppedApp();
    const { folder, fileSize } = createDatabaseFolder({ "app.db-wal": wal });
    const { connection } = openFakeConnection(folder);

    expect(() => createDatabase(connection, schema, { fileSize })).toThrow("WAL");

    expect(readFileSync(join(folder, "app.db-wal"))).toEqual(Buffer.from(wal));
  });

  describe.each(["", "-wal"])('with a `fileSize` that throws for "%s"', (broken) => {
    const fileSize = (suffix: string) => {
      if (suffix === broken) {
        throw new Error("The file module failed");
      }
      return 0;
    };

    it("opens nothing, and answers each query with that failure", () => {
      const open = vi.fn(() => createFakeConnection().connection);

      const db = createDatabase(open, schema, { fileSize });

      expect(open).not.toHaveBeenCalled();
      expect(() => db.select().from(lists).all()).toThrow("The file module failed");
    });

    it("throws that failure over a connection the app has opened, and keeps the WAL", () => {
      const { wal } = filesOfStoppedApp();
      const { folder } = createDatabaseFolder({ "app.db-wal": wal });
      const { connection } = openFakeConnection(folder);

      expect(() => createDatabase(connection, schema, { fileSize })).toThrow(
        "The file module failed",
      );

      expect(readFileSync(join(folder, "app.db-wal"))).toEqual(Buffer.from(wal));
    });
  });

  it("leaves a WAL without its file to SQLite, which deletes it, when the app passes no size", () => {
    const { wal } = filesOfStoppedApp();
    const { folder } = createDatabaseFolder({ "app.db-wal": wal });

    const db = createDatabase(() => openFakeConnection(folder).connection, schema);

    expect(db.values("SELECT name FROM sqlite_master")).toEqual([]);
    expect(readFileSync(join(folder, "app.db-wal"))).toEqual(Buffer.alloc(0));
  });
});

describe("the connection that stands in for a file that did not open", () => {
  it("finds no row, so a unit that reads once as it loads still loads", () => {
    expect(standIn().getFirstSync("SELECT total_changes() AS changes")).toBeNull();
  });

  it("refuses a write with the failure of the open", () => {
    expect(() => {
      standIn().execSync("DELETE FROM lists");
    }).toThrow("unable to open database file");
  });
});
