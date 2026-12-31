import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vite-plus/test";

import { createDatabase, wipeDatabase } from "#src/index.ts";
import { createFakeConnection } from "#test/fake-connection.ts";
import { applyMigrations, lists, schema } from "#test/fixture/index.ts";

/** The device's database with one list, and the count of statements SQLite holds for it. */
function openDevice() {
  const { connection, sqlite, liveStatements } = createFakeConnection();
  applyMigrations(sqlite);
  sqlite.exec("INSERT INTO lists (name) VALUES ('Groceries')");

  return { db: createDatabase(connection, schema), liveStatements };
}

type Device = ReturnType<typeof openDevice>["db"];

const groceries = { id: 1, name: "Groceries" };
const chores = { name: "Chores" };

type Result = object | number | undefined;

/** Every way a query runs at once, with what it returns. */
const QUERIES: { query: string; run: (db: Device) => Result | Promise<Result>; result: Result }[] =
  [
    {
      query: "insert().run()",
      run: (db) => db.insert(lists).values(chores).run(),
      result: { changes: 1, lastInsertRowId: 2 },
    },
    {
      query: "an awaited insert()",
      run: (db) => db.insert(lists).values(chores),
      result: { changes: 1, lastInsertRowId: 2 },
    },
    {
      query: "insert().returning().get()",
      run: (db) => db.insert(lists).values(chores).returning().get(),
      result: { id: 2, name: "Chores" },
    },
    {
      query: "update().run()",
      run: (db) => db.update(lists).set(chores).run(),
      result: { changes: 1, lastInsertRowId: 1 },
    },
    {
      query: "an awaited delete()",
      run: (db) => db.delete(lists),
      result: { changes: 1, lastInsertRowId: 1 },
    },
    { query: "select().all()", run: (db) => db.select().from(lists).all(), result: [groceries] },
    { query: "select().get()", run: (db) => db.select().from(lists).get(), result: groceries },
    {
      query: "select().values()",
      run: (db) => db.select().from(lists).values(),
      result: [[1, "Groceries"]],
    },
    { query: "$count()", run: (db) => db.$count(lists), result: 1 },
    { query: "a raw run()", run: (db) => db.run("DELETE FROM lists").changes, result: 1 },
    { query: "a raw all()", run: (db) => db.all("SELECT * FROM lists"), result: [groceries] },
    { query: "a raw get()", run: (db) => db.get("SELECT * FROM lists"), result: groceries },
    {
      query: "a raw values()",
      run: (db) => db.values("SELECT * FROM lists"),
      result: [[1, "Groceries"]],
    },
    {
      query: "query.findMany().sync()",
      run: (db) => db.query.lists.findMany().sync(),
      result: [groceries],
    },
    {
      query: "an awaited query.findFirst()",
      run: (db) => db.query.lists.findFirst(),
      result: groceries,
    },
  ];

describe("the statements of createDatabase", () => {
  it.each(QUERIES)("frees the statement of $query", async ({ run, result }) => {
    const { db, liveStatements } = openDevice();

    expect(await run(db)).toEqual(result);

    expect(liveStatements()).toBe(0);
  });

  it("frees the begin, the commit and the savepoints of a transaction", async () => {
    const { db, liveStatements } = openDevice();

    db.transaction((tx) => {
      tx.insert(lists).values(chores).run();
      tx.transaction((inner) => {
        inner.query.lists.findMany().sync();
      });
    });

    expect(liveStatements()).toBe(0);
    expect(await db.$count(lists)).toBe(2);
  });

  it("frees the rollback of a transaction that throws, and rolls it back", async () => {
    const { db, liveStatements } = openDevice();

    expect(() => {
      db.transaction((tx) => {
        tx.insert(lists).values(chores).run();
        throw new Error("The app's own failure");
      });
    }).toThrow("The app's own failure");

    expect(liveStatements()).toBe(0);
    expect(await db.$count(lists)).toBe(1);
  });

  it.each([
    { query: "a write", run: (db: Device) => db.insert(lists).values(groceries).run() },
    {
      query: "a read of its rows",
      run: (db: Device) => db.insert(lists).values(groceries).returning().get(),
    },
  ])("frees the statement of $query that throws, and keeps its error", ({ run }) => {
    const { db, liveStatements } = openDevice();

    expect(() => run(db)).toThrow("UNIQUE constraint failed: lists.id");

    expect(liveStatements()).toBe(0);
  });

  it("keeps the statement of a prepared query for its owner", () => {
    const { db, liveStatements } = openDevice();
    const add = db
      .insert(lists)
      .values({ name: sql.placeholder("name") })
      .prepare();

    add.run({ name: "Chores" });
    add.run({ name: "Books" });

    expect(liveStatements()).toBe(1);
    expect(db.select().from(lists).values()).toEqual([
      [1, "Groceries"],
      [2, "Chores"],
      [3, "Books"],
    ]);
  });

  it("keeps one statement for the owner of a prepared `db.query`", () => {
    const { db, liveStatements } = openDevice();
    const find = db.query.lists.findFirst({ where: eq(lists.id, sql.placeholder("id")) }).prepare();
    db.insert(lists).values(chores).run();

    const names = [1, 2, 1, 2].map((id) => find.get({ id })?.name);

    expect(names).toEqual(["Groceries", "Chores", "Groceries", "Chores"]);
    expect(liveStatements()).toBe(1);
  });

  it("frees what a wipe runs", () => {
    const { db, liveStatements } = openDevice();

    wipeDatabase(db);

    expect(liveStatements()).toBe(0);
  });
});
