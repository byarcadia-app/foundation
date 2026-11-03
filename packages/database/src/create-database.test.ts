import { describe, expect, it } from "vite-plus/test";

import { createDatabase } from "#src/index.ts";
import { createFakeConnection } from "#test/fake-connection.ts";
import { applyMigrations, lists, schema } from "#test/fixture/index.ts";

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
});
