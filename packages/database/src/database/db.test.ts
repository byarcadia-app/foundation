import { describe, expect, it } from "vite-plus/test";

import { createDatabase } from "#src/index.ts";
import { openTestDb } from "#src/testing/index.ts";
import { createFakeConnection } from "#test/fake-connection.ts";
import { applyMigrations, lists, migrationsFolder, schema } from "#test/fixture/index.ts";
import { addItem, titlesOf } from "#test/fixture/queries.ts";

describe("Db", () => {
  it("takes the test database and its transaction", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const list = db.insert(lists).values({ name: "Groceries" }).returning().get();

    addItem(db, list.id, "Milk");
    db.transaction((tx) => {
      addItem(tx, list.id, "Bread");
    });

    expect(titlesOf(db, list.id)).toEqual(["Milk", "Bread"]);
  });

  it("takes the device database and its transaction", () => {
    const { connection, sqlite } = createFakeConnection();
    applyMigrations(sqlite);
    const db = createDatabase(connection, schema);
    const list = db.insert(lists).values({ name: "Groceries" }).returning().get();

    addItem(db, list.id, "Milk");
    db.transaction((tx) => {
      addItem(tx, list.id, "Bread");
    });

    expect(titlesOf(db, list.id)).toEqual(["Milk", "Bread"]);
  });
});
