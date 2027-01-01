import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, expectTypeOf, it, onTestFinished } from "vite-plus/test";

import { createDatabase, wipeDatabase, type Seed, type WipeOptions } from "#src/index.ts";
import { openTestDb } from "#src/testing/index.ts";
import { createFakeConnection } from "#test/fake-connection.ts";
import { applyMigrations, items, lists, migrationsFolder, schema } from "#test/fixture/index.ts";
import { addItem } from "#test/fixture/queries.ts";

const SECRET = "zebra-crossing";
const JOURNAL = "CREATE TABLE __drizzle_migrations (id SERIAL PRIMARY KEY, hash text, created_at)";

/** The app's database as a device holds it, in a file, with what a person wrote in both tables. */
function openDevice() {
  const { connection, sqlite } = createFakeConnection();
  applyMigrations(sqlite);
  sqlite.exec(`${JOURNAL}; INSERT INTO __drizzle_migrations (hash) VALUES ('first'), ('second')`);
  const db = createDatabase(connection, schema);
  const path = sqlite.location();
  if (path === null) {
    throw new Error("The fake connection has no file");
  }

  const list = db.insert(lists).values({ name: SECRET }).returning().get();
  for (let count = 0; count < 200; count += 1) {
    addItem(db, list.id, `${SECRET} ${count}`);
  }

  return {
    db,
    sqlite,
    path,
    /** The files that hold the text, by their ending. */
    filesWithText: () =>
      ["", "-wal"].filter(
        (ending) => existsSync(path + ending) && readFileSync(path + ending).includes(SECRET),
      ),
    count: (table: string) => sqlite.prepare(`SELECT count(*) AS n FROM "${table}"`).get()?.n,
  };
}

const seedLists: Seed<typeof schema>["run"] = (tx) => {
  tx.insert(lists).values({ id: 1, name: "Groceries" }).run();
};

describe("wipeDatabase", () => {
  it("empties every table but the applied migrations", () => {
    const { db, count } = openDevice();

    wipeDatabase(db);

    expect([count("lists"), count("items"), count("sqlite_sequence")]).toEqual([0, 0, 0]);
    expect(count("__drizzle_migrations")).toBe(2);
  });

  it("leaves the text in neither the file nor the WAL", () => {
    const { db, sqlite, filesWithText } = openDevice();
    // The checkpoint puts the rows in the file too, and the next write opens the log again.
    sqlite.exec("CREATE INDEX by_title ON items (title); ANALYZE; PRAGMA wal_checkpoint(FULL)");
    sqlite.exec(`UPDATE lists SET name = '${SECRET} again'`);
    expect(filesWithText()).toEqual(["", "-wal"]);

    wipeDatabase(db);

    expect(filesWithText()).toEqual([]);
  });

  it("empties a table whose foreign key restricts the delete, and turns foreign keys on again", () => {
    const { db, sqlite, count } = openDevice();
    sqlite.exec(
      "CREATE TABLE a_folder (id integer PRIMARY KEY, up integer REFERENCES a_folder ON DELETE RESTRICT)",
    );
    sqlite.exec("INSERT INTO a_folder VALUES (1, NULL), (2, 1)");

    wipeDatabase(db);

    expect(count("a_folder")).toBe(0);
    expect(sqlite.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
  });

  it("empties the tables that triggers copy the deleted rows into", () => {
    const { db, sqlite, count, filesWithText } = openDevice();
    sqlite.exec("CREATE TABLE a_trash (title text); CREATE TABLE b_trash (title text)");
    sqlite.exec(`CREATE TRIGGER keep AFTER DELETE ON items
      BEGIN INSERT INTO b_trash VALUES (old.title); END`);
    sqlite.exec(`CREATE TRIGGER keep_again AFTER DELETE ON b_trash
      BEGIN INSERT INTO a_trash VALUES (old.title); END`);

    wipeDatabase(db);

    expect([count("a_trash"), count("b_trash")]).toEqual([0, 0]);
    expect(filesWithText()).toEqual([]);
  });

  it("keeps every row when a trigger refuses to let one go", () => {
    const { db, sqlite, count } = openDevice();
    sqlite.exec(
      "CREATE TRIGGER stay BEFORE DELETE ON items WHEN old.id = 7 BEGIN SELECT RAISE(IGNORE); END",
    );

    expect(() => {
      wipeDatabase(db);
    }).toThrow("items");

    expect([count("lists"), count("items")]).toEqual([1, 200]);
  });

  it("clears a full-text index that `reseed` rebuilds", () => {
    const { db, sqlite, filesWithText } = openDevice();
    sqlite.exec(
      "CREATE VIRTUAL TABLE found USING fts5(title, tokenize = \"unicode61 tokenchars '-'\")",
    );
    sqlite.exec("INSERT INTO found SELECT title FROM items");

    wipeDatabase(db, {
      reseed: (tx) => {
        tx.run("INSERT INTO found(found) VALUES ('rebuild')");
      },
    });

    expect(sqlite.prepare("SELECT * FROM found").all()).toEqual([]);
    expect(filesWithText()).toEqual([]);
  });

  it("writes the default rows after the deletes", () => {
    const { db } = openDevice();

    wipeDatabase(db, { reseed: seedLists });

    expect(db.select().from(lists).all()).toEqual([{ id: 1, name: "Groceries" }]);
  });

  it("keeps every row when `reseed` throws", () => {
    const { db, sqlite, count } = openDevice();

    expect(() => {
      wipeDatabase(db, {
        reseed: () => {
          throw new Error("A bad default row");
        },
      });
    }).toThrow("A bad default row");

    expect([count("lists"), count("items")]).toEqual([1, 200]);
    expect(sqlite.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
  });

  it("keeps every row when `reseed` writes a foreign key that names no row", () => {
    const { db, count } = openDevice();

    expect(() => {
      wipeDatabase(db, {
        reseed: (tx) => {
          addItem(tx, 7, "Milk");
        },
      });
    }).toThrow("items → lists");

    expect([count("lists"), count("items")]).toEqual([1, 200]);
  });

  it("throws when another connection holds the WAL, and clears it when run again", () => {
    const { db, path, count, filesWithText } = openDevice();
    const reader = new DatabaseSync(path);
    onTestFinished(() => {
      reader.close();
    });
    reader.exec("BEGIN");
    reader.prepare("SELECT * FROM lists").all();

    expect(() => {
      wipeDatabase(db);
    }).toThrow("another connection");
    expect(count("items")).toBe(0);
    expect(filesWithText()).not.toEqual([]);

    reader.exec("COMMIT");
    wipeDatabase(db);

    expect(filesWithText()).toEqual([]);
  });

  it("throws inside a transaction, which keeps every row", () => {
    const { db, count } = openDevice();

    expect(() => {
      db.transaction((tx) => {
        wipeDatabase(tx);
      });
    }).toThrow("VACUUM");

    expect([count("lists"), count("items")]).toEqual([1, 200]);
  });

  it("runs on the test database, which keeps its migrations", async () => {
    const { db, sqlite } = await openTestDb(schema, migrationsFolder);
    db.insert(lists).values({ name: SECRET }).run();

    wipeDatabase(db, { reseed: seedLists });

    expect(db.select().from(items).all()).toEqual([]);
    expect(db.select().from(lists).all()).toEqual([{ id: 1, name: "Groceries" }]);
    expect(sqlite.prepare("SELECT count(*) AS n FROM __drizzle_migrations").get()).toEqual({
      n: 2,
    });
  });

  it("refuses an async `reseed`", () => {
    expectTypeOf<() => Promise<void>>().not.toExtend<
      NonNullable<WipeOptions<typeof schema>["reseed"]>
    >();
  });
});
