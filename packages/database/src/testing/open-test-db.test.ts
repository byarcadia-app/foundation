import { eq } from "drizzle-orm";
import { describe, expect, it } from "vite-plus/test";

import { openTestDb } from "#src/testing/index.ts";
import { items, lists, migrationsFolder, schema } from "#test/fixture/index.ts";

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
