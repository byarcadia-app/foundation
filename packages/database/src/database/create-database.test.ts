import { describe, expect, it } from "vite-plus/test";

import { createDatabase, wipeDatabase } from "#src/index.ts";
import { createFakeConnection } from "#test/fake-connection.ts";
import { applyMigrations, BROKEN_FILE, lists, schema } from "#test/fixture/index.ts";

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
