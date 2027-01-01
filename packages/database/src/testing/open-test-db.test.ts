import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { eq } from "drizzle-orm";
import { describe, expect, it, onTestFinished } from "vite-plus/test";

import { items, lists, migrationsFolder, RECREATE_LISTS, schema } from "#test/fixture/index.ts";
import migrations from "#test/fixture/migrations/migrations.js";

import { openOlderTestDb, openTestDb } from "./index.ts";

/** What a person had written before the second migration added `items.done`. */
const OLD_ROWS = `INSERT INTO lists (id, name) VALUES (1, 'Groceries');
  INSERT INTO items (list_id, title) VALUES (1, 'Milk')`;

/** The app's migrations folder on the disk, with a third migration after the fixture's two. */
function folderWithThird(migration: string): string {
  const folder = mkdtempSync(join(tmpdir(), "migrations-"));
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  cpSync(migrationsFolder, folder, { recursive: true });
  writeFileSync(join(folder, "0002_third.sql"), migration);
  const entries = [
    ...migrations.journal.entries,
    { idx: 2, when: 1793741910000, tag: "0002_third" },
  ];
  writeFileSync(join(folder, "meta/_journal.json"), JSON.stringify({ entries }));

  return folder;
}

describe("openTestDb", () => {
  it("migrates the app's schema to its latest migration", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);

    const list = db.insert(lists).values({ name: "Groceries" }).returning().get();
    db.insert(items).values({ listId: list.id, title: "Milk", done: true }).run();

    expect(db.select().from(items).all()).toEqual([
      { id: 1, listId: list.id, title: "Milk", done: true },
    ]);
  });

  it("deletes a list's items with the list, as the cascade in the schema says", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const groceries = db.insert(lists).values({ name: "Groceries" }).returning().get();
    const chores = db.insert(lists).values({ name: "Chores" }).returning().get();
    db.insert(items)
      .values([
        { listId: groceries.id, title: "Milk" },
        { listId: chores.id, title: "Dishes" },
      ])
      .run();

    db.delete(lists).where(eq(lists.id, groceries.id)).run();

    expect(db.select({ title: items.title }).from(items).all()).toEqual([{ title: "Dishes" }]);
  });

  it("rolls back only the writes of an inner transaction that throws", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);

    db.transaction((tx) => {
      tx.insert(lists).values({ name: "Groceries" }).run();
      expect(() =>
        tx.transaction((inner) => {
          inner.insert(lists).values({ name: "Chores" }).run();
          throw new Error("A write the inner transaction refuses");
        }),
      ).toThrow("A write the inner transaction refuses");
      tx.insert(lists).values({ name: "Books" }).run();
    });

    expect(db.select({ name: lists.name }).from(lists).all()).toEqual([
      { name: "Groceries" },
      { name: "Books" },
    ]);
  });

  it("keeps what `.run()` wrote inside a transaction", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);

    db.transaction((tx) => {
      tx.insert(lists).values({ name: "Groceries" }).run();
    });

    expect(db.select({ name: lists.name }).from(lists).all()).toEqual([{ name: "Groceries" }]);
  });
});

describe("openOlderTestDb", () => {
  it("runs the migrations the database lacks over its old rows, once", async () => {
    const { db, sqlite, migrate } = await openOlderTestDb(schema, migrationsFolder, {
      applied: 1,
    });
    sqlite.exec(OLD_ROWS);
    expect(sqlite.prepare("SELECT * FROM items").all()).toEqual([
      { id: 1, list_id: 1, title: "Milk" },
    ]);

    await migrate();
    await migrate();

    expect(db.select().from(items).all()).toEqual([
      { id: 1, listId: 1, title: "Milk", done: false },
    ]);
  });

  it("keeps the items of a list whose table a migration recreates, as the gate does", async () => {
    const folder = folderWithThird(RECREATE_LISTS);
    const { db, sqlite, migrate } = await openOlderTestDb(schema, folder, { applied: 2 });
    sqlite.exec(OLD_ROWS);

    await migrate();

    expect(db.select({ title: items.title }).from(items).all()).toEqual([{ title: "Milk" }]);
    expect(db.insert(lists).values({ name: "Chores" }).returning().get()).toEqual({
      id: 2,
      name: "Chores",
    });
    expect(sqlite.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
  });

  it("fills a column with its name where a recreated table adds it, as SQLite does on the device", async () => {
    const folder = folderWithThird(
      [
        "CREATE TABLE `__new_lists` (`id` integer PRIMARY KEY, `name` text NOT NULL, `color` text);",
        'INSERT INTO `__new_lists`("id", "name", "color") SELECT "id", "name", "color" FROM `lists`;',
        "DROP TABLE `lists`;",
        "ALTER TABLE `__new_lists` RENAME TO `lists`;",
      ].join("--> statement-breakpoint\n"),
    );
    const { sqlite, migrate } = await openOlderTestDb(schema, folder, { applied: 2 });
    sqlite.exec(OLD_ROWS);

    await migrate();

    expect(sqlite.prepare("SELECT * FROM lists").all()).toEqual([
      { id: 1, name: "Groceries", color: "color" },
    ]);
  });

  it("rejects with a migration that fails, and leaves the old rows as they were", async () => {
    const folder = folderWithThird(
      "DELETE FROM items;--> statement-breakpoint\nINSERT INTO nowhere VALUES (1);",
    );
    const { db, sqlite, migrate } = await openOlderTestDb(schema, folder, { applied: 1 });
    sqlite.exec(OLD_ROWS);

    await expect(migrate()).rejects.toThrow("nowhere");

    expect(sqlite.prepare("SELECT * FROM items").all()).toEqual([
      { id: 1, list_id: 1, title: "Milk" },
    ]);
    expect(db.select().from(lists).all()).toEqual([{ id: 1, name: "Groceries" }]);
  });

  it("rejects with the foreign key a migration broke, as the gate reports it", async () => {
    const folder = folderWithThird("DELETE FROM lists;");
    const { sqlite, migrate } = await openOlderTestDb(schema, folder, { applied: 2 });
    sqlite.exec(OLD_ROWS);

    await expect(migrate()).rejects.toThrow(
      "Rows whose foreign key names no row: items → lists (1 row)",
    );
  });

  it("opens before the first migration, and after the last", async () => {
    const none = await openOlderTestDb(schema, migrationsFolder, { applied: 0 });
    const all = await openOlderTestDb(schema, migrationsFolder, { applied: 2 });

    expect(() => none.db.select().from(lists).all()).toThrow("no such table");
    expect(all.db.select().from(items).all()).toEqual([]);
  });

  it.each([3, -1, 1.5, Number.NaN])(
    "refuses %d migrations of a folder that holds two",
    async (count) => {
      await expect(openOlderTestDb(schema, migrationsFolder, { applied: count })).rejects.toThrow(
        "the folder holds 2",
      );
    },
  );
});
