import { render, screen } from "@testing-library/react";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { Component, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { type Db, MigrationGate, type Migrations, type Seed } from "#src/index.ts";
import { openTestDb } from "#src/testing/index.ts";
import { migrationsFolder, schema } from "#test/fixture/index.ts";
import migrations from "#test/fixture/migrations/migrations.js";

/** A table only the gate's migration creates: a child that reads it fails before that migration. */
const notes = sqliteTable("notes", {
  id: integer().primaryKey({ autoIncrement: true }),
  text: text().notNull(),
});

const CREATE_NOTES =
  "CREATE TABLE `notes` (`id` integer PRIMARY KEY AUTOINCREMENT, `text` text NOT NULL);";

/** A migration SQLite refuses: it rolls back, and the gate draws the app's error screen. */
const FAILING_MIGRATION = "CREATE TABLE `notes` (";

/** The fixture's migrations as drizzle-kit writes them for Expo, and one more on top. */
function withMigration(statement: string): Migrations {
  const latest = migrations.journal.entries.at(-1);
  if (latest === undefined) {
    throw new Error("The fixture has no migration");
  }
  const idx = latest.idx + 1;

  return {
    journal: {
      entries: [
        ...migrations.journal.entries,
        { idx, when: latest.when + 1, tag: `000${idx}_notes`, breakpoints: true },
      ],
    },
    migrations: { ...migrations.migrations, [`m000${idx}`]: statement },
  };
}

/** What drizzle-kit 0.31.11 writes when `lists.name` gains a default: SQLite recreates the table. */
const RECREATE_LISTS = [
  "PRAGMA foreign_keys=OFF;",
  "CREATE TABLE `__new_lists` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL, `name` text DEFAULT 'List' NOT NULL);",
  'INSERT INTO `__new_lists`("id", "name") SELECT "id", "name" FROM `lists`;',
  "DROP TABLE `lists`;",
  "ALTER TABLE `__new_lists` RENAME TO `lists`;",
  "PRAGMA foreign_keys=ON;",
].join("--> statement-breakpoint\n");

/** A migration that deletes list 1: the check finds the foreign key of an item in it broken. */
const ORPHAN_ITEMS = `${CREATE_NOTES}--> statement-breakpoint\nDELETE FROM \`lists\` WHERE \`id\` = 1;`;

/** The two reports that go out as the gate mounts a screen, and the role that screen shows. */
const REPORT_CASES = [
  { outcome: "a failed migration", statement: FAILING_MIGRATION, role: "alert" },
  { outcome: "a broken foreign key", statement: ORPHAN_ITEMS, role: "list" },
];

/** A child of `lists` each test creates with its own `onDelete`. */
const cards = sqliteTable("cards", {
  id: integer().primaryKey(),
  listId: integer("list_id"),
  text: text().notNull(),
});

/** A screen that reads the notes as it renders. */
function Notes({ db }: { db: Db<typeof schema> }) {
  const rows = db.select().from(notes).all();

  return (
    <ul>
      {rows.map((note) => (
        <li key={note.id}>{note.text}</li>
      ))}
    </ul>
  );
}

/** A screen that reads the cards as it renders. */
function Cards({ db }: { db: Db<typeof schema> }) {
  const rows = db.select().from(cards).all();

  return (
    <ul>
      {rows.map((card) => (
        <li key={card.id}>{card.text}</li>
      ))}
    </ul>
  );
}

/** The app's error boundary: it shows the message of what its tree threw. */
class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    const { error } = this.state;

    return error === null ? this.props.children : <p role="alert">{error.message}</p>;
  }
}

describe("MigrationGate", () => {
  it("renders nothing while it migrates, then its children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);

    const { container } = render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={vi.fn()}
        renderError={() => null}>
        <Notes db={db} />
      </MigrationGate>,
    );

    expect(container.innerHTML).toBe("");
    expect(await screen.findByRole("list")).toBeDefined();
  });

  it("reports a failed migration once and draws the app's error screen", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const onError = vi.fn();
    const gate = () => (
      <MigrationGate
        db={db}
        migrations={withMigration(FAILING_MIGRATION)}
        onError={(cause, context) => {
          onError(cause, context);
        }}
        renderError={(error) => <p role="alert">{error.message}</p>}>
        <Notes db={db} />
      </MigrationGate>
    );

    const { rerender } = render(gate());
    const alert = await screen.findByRole("alert");
    rerender(gate());

    expect(onError).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "migrate" });
    expect(alert.textContent).toContain(FAILING_MIGRATION);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("seeds once, after the migrations, when the flag reads false", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    let seeded = false;
    const run = vi.fn((tx: Db<typeof schema>): undefined => {
      tx.insert(notes)
        .values([{ text: "Welcome" }, { text: "Tips" }])
        .run();
    });

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={vi.fn()}
        renderError={() => null}
        seed={{
          storage: {
            read: () => seeded,
            write: () => {
              seeded = true;
            },
          },
          run,
        }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    const items = await screen.findAllByRole("listitem");

    expect(items.map((item) => item.textContent)).toEqual(["Welcome", "Tips"]);
    expect(run).toHaveBeenCalledOnce();
    expect(seeded).toBe(true);
  });

  it("does not seed when the flag reads true", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const run = vi.fn();
    const write = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={vi.fn()}
        renderError={() => null}
        seed={{ storage: { read: () => true, write }, run }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(run).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it("rolls back a seed that throws, reports it, writes the flag and renders the children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const failure = new Error("A default row the schema refuses");
    const onError = vi.fn();
    let seeded = false;

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={onError}
        renderError={() => null}
        seed={{
          storage: {
            read: () => seeded,
            write: () => {
              seeded = true;
            },
          },
          run: (tx) => {
            tx.insert(notes).values({ text: "Welcome" }).run();
            throw failure;
          },
        }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "seed" });
    expect(seeded).toBe(true);
  });

  it("reports a flag that fails to write and renders the children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const failure = new Error("The app's storage refused the write");
    const onError = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={onError}
        renderError={() => null}
        seed={{
          storage: {
            read: () => false,
            write: () => {
              throw failure;
            },
          },
          run: (tx) => {
            tx.insert(notes).values({ text: "Welcome" }).run();
          },
        }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    const items = await screen.findAllByRole("listitem");

    expect(items.map((item) => item.textContent)).toEqual(["Welcome"]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "seed" });
  });

  it("reports both a seed that throws and a flag that fails to write, and renders the children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const runFailure = new Error("A default row the schema refuses");
    const flagFailure = new Error("The app's storage refused the write");
    const onError = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={onError}
        renderError={() => null}
        seed={{
          storage: {
            read: () => false,
            write: () => {
              throw flagFailure;
            },
          },
          run: () => {
            throw runFailure;
          },
        }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(onError.mock.calls).toEqual([
      [runFailure, { operation: "seed" }],
      [flagFailure, { operation: "seed" }],
    ]);
  });

  it("seeds again at the next launch when the flag failed to write, and a replacing run leaves one copy", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const run = vi.fn((tx: Db<typeof schema>): undefined => {
      tx.delete(notes).run();
      tx.insert(notes)
        .values([{ text: "Welcome" }, { text: "Tips" }])
        .run();
    });
    const seed: Seed<typeof schema> = {
      storage: {
        read: () => false,
        write: () => {
          throw new Error("The app's storage refused the write");
        },
      },
      run,
    };
    const launch = () =>
      render(
        <MigrationGate
          db={db}
          migrations={withMigration(CREATE_NOTES)}
          onError={vi.fn()}
          renderError={() => null}
          seed={seed}>
          <Notes db={db} />
        </MigrationGate>,
      );

    const first = launch();
    await screen.findAllByRole("listitem");
    first.unmount();
    launch();
    const items = await screen.findAllByRole("listitem");

    expect(run).toHaveBeenCalledTimes(2);
    expect(items.map((item) => item.textContent)).toEqual(["Welcome", "Tips"]);
  });

  describe("a migration that recreates a parent table", () => {
    it.each([
      { onDelete: "cascade", clause: " ON DELETE cascade" },
      { onDelete: "set null", clause: " ON DELETE set null" },
      { onDelete: "no action", clause: "" },
    ])("keeps the rows of a child whose onDelete is $onDelete", async ({ clause }) => {
      const { db, sqlite } = await openTestDb(schema, migrationsFolder);
      sqlite.exec(
        `CREATE TABLE cards (id integer PRIMARY KEY, list_id integer REFERENCES lists(id)${clause}, text text NOT NULL);`,
      );
      db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
      db.insert(cards)
        .values([
          { listId: 1, text: "Milk" },
          { listId: 1, text: "Bread" },
        ])
        .run();
      const onError = vi.fn();

      render(
        <MigrationGate
          db={db}
          migrations={withMigration(RECREATE_LISTS)}
          onError={onError}
          renderError={(error) => <p role="alert">{error.message}</p>}>
          <Cards db={db} />
        </MigrationGate>,
      );
      await screen.findAllByRole("listitem");

      expect(db.select().from(cards).all()).toEqual([
        { id: 1, listId: 1, text: "Milk" },
        { id: 2, listId: 1, text: "Bread" },
      ]);
      expect(onError).not.toHaveBeenCalled();
    });
  });

  it.each([
    { outcome: "succeeds", statement: CREATE_NOTES, role: "list" },
    { outcome: "fails", statement: FAILING_MIGRATION, role: "alert" },
  ])("turns foreign keys back on once a migration $outcome", async ({ statement, role }) => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(statement)}
        onError={vi.fn()}
        renderError={(error) => <p role="alert">{error.message}</p>}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole(role);
    db.delete(schema.lists).run();

    expect(db.select().from(schema.items).all()).toEqual([]);
  });

  it("reports the foreign keys a migration broke, and renders the children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const onError = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(ORPHAN_ITEMS)}
        onError={onError}
        renderError={() => null}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining("items → lists (1 row)") }),
      { operation: "migrate" },
    );
  });

  it("reports a violation on the launch that caused it, and not on the next launch", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const orphaning = withMigration(ORPHAN_ITEMS);
    const launch = async () => {
      const onError = vi.fn();
      const { unmount } = render(
        <MigrationGate db={db} migrations={orphaning} onError={onError} renderError={() => null}>
          <Notes db={db} />
        </MigrationGate>,
      );
      await screen.findByRole("list");
      unmount();
      return onError;
    };

    const first = await launch();
    const second = await launch();

    expect(first).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining("items → lists (1 row)") }),
      { operation: "migrate" },
    );
    expect(second).not.toHaveBeenCalled();
  });

  it("reports a foreign key the check cannot follow, and renders the children", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const onError = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(
          // `lists.name` is not unique, so SQLite cannot look a tag's list up by it.
          `${CREATE_NOTES}--> statement-breakpoint\nCREATE TABLE \`tags\` (\`id\` integer PRIMARY KEY, \`list_name\` text REFERENCES \`lists\`(\`name\`));`,
        )}
        onError={onError}
        renderError={() => null}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining("foreign key mismatch") }),
      { operation: "migrate" },
    );
  });

  it.each(REPORT_CASES)(
    "reports $outcome before the app's screen mounts",
    async ({ statement, role }) => {
      const { db } = await openTestDb(schema, migrationsFolder);
      db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
      db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
      const onError = vi.fn();
      let reportsAtMount: number | undefined;
      /**
       * The app's screen: it counts the reports as it mounts, where an app hides its splash screen,
       * and shows its content after, so the test's query finds it only once the count is in.
       */
      function Screen({ children }: { children: ReactNode }) {
        const content = useRef<HTMLDivElement>(null);
        useEffect(() => {
          reportsAtMount ??= onError.mock.calls.length;
          if (content.current !== null) {
            content.current.hidden = false;
          }
        }, []);

        return (
          <div hidden ref={content}>
            {children}
          </div>
        );
      }

      render(
        <MigrationGate
          db={db}
          migrations={withMigration(statement)}
          onError={onError}
          renderError={(error) => (
            <Screen>
              <p role="alert">{error.message}</p>
            </Screen>
          )}>
          <Screen>
            <Notes db={db} />
          </Screen>
        </MigrationGate>,
      );
      await screen.findByRole(role);

      expect(reportsAtMount).toBe(1);
    },
  );

  it.each(REPORT_CASES)(
    "reports $outcome after a screen's layout effect and before its effect",
    async ({ statement, role }) => {
      const { db } = await openTestDb(schema, migrationsFolder);
      db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
      db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
      const order: string[] = [];
      /** The app's screen: it logs its mount effects, and shows its content after the last one. */
      function Screen({ children }: { children: ReactNode }) {
        const content = useRef<HTMLDivElement>(null);
        useLayoutEffect(() => {
          order.push("screen layout effect");
        }, []);
        useEffect(() => {
          order.push("screen effect");
          if (content.current !== null) {
            content.current.hidden = false;
          }
        }, []);

        return (
          <div hidden ref={content}>
            {children}
          </div>
        );
      }

      render(
        <MigrationGate
          db={db}
          migrations={withMigration(statement)}
          onError={(_cause, { operation }) => {
            order.push(`report ${operation}`);
          }}
          renderError={(error) => (
            <Screen>
              <p role="alert">{error.message}</p>
            </Screen>
          )}>
          <Screen>
            <Notes db={db} />
          </Screen>
        </MigrationGate>,
      );
      await screen.findByRole(role);

      expect(order).toEqual(["screen layout effect", "report migrate", "screen effect"]);
    },
  );

  it("reports a broken foreign key before the seed runs, and mounts the app's screens after it", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const order: string[] = [];
    /** The app's screen: it logs its layout effect. */
    function Screen({ children }: { children: ReactNode }) {
      useLayoutEffect(() => {
        order.push("screen mounts");
      }, []);

      return children;
    }

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(ORPHAN_ITEMS)}
        onError={(_cause, { operation }) => {
          order.push(`report ${operation}`);
        }}
        renderError={() => null}
        seed={{
          storage: { read: () => false, write: vi.fn() },
          run: (tx) => {
            tx.insert(notes).values({ text: "Welcome" }).run();
            order.push("seed runs");
          },
        }}>
        <Screen>
          <Notes db={db} />
        </Screen>
      </MigrationGate>,
    );
    await screen.findAllByRole("listitem");

    expect(order).toEqual(["report migrate", "seed runs", "screen mounts"]);
  });

  it("neither seeds nor reports when it unmounts before the migrations settle", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const onError = vi.fn();
    const run = vi.fn();
    const write = vi.fn();

    const { unmount } = render(
      <MigrationGate
        db={db}
        migrations={withMigration(ORPHAN_ITEMS)}
        onError={onError}
        renderError={() => null}
        seed={{ storage: { read: () => false, write }, run }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    unmount();
    await vi.waitFor(() => db.select().from(notes).all());

    expect(onError).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it("hands an onError that throws on a failed seed to the app's error boundary, and writes the flag", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { db } = await openTestDb(schema, migrationsFolder);
    const write = vi.fn();

    render(
      <Boundary>
        <MigrationGate
          db={db}
          migrations={withMigration(CREATE_NOTES)}
          onError={() => {
            throw new Error("The app's reporter failed");
          }}
          renderError={() => null}
          seed={{
            storage: { read: () => false, write },
            run: () => {
              throw new Error("A default row the schema refuses");
            },
          }}>
          <Notes db={db} />
        </MigrationGate>
      </Boundary>,
    );
    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("The app's reporter failed");
    expect(write).toHaveBeenCalledExactlyOnceWith(true);
    vi.mocked(console.error).mockRestore();
  });

  it("seeds and writes the flag when onError throws on a broken foreign key", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const run = vi.fn();
    const write = vi.fn();

    render(
      <Boundary>
        <MigrationGate
          db={db}
          migrations={withMigration(ORPHAN_ITEMS)}
          onError={() => {
            throw new Error("The app's reporter failed");
          }}
          renderError={() => null}
          seed={{ storage: { read: () => false, write }, run }}>
          <Notes db={db} />
        </MigrationGate>
      </Boundary>,
    );
    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("The app's reporter failed");
    expect(run).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledExactlyOnceWith(true);
    vi.mocked(console.error).mockRestore();
  });

  it("refuses an async seed, whose writes would land after its transaction commits", () => {
    expectTypeOf<(tx: Db<typeof schema>) => Promise<void>>().not.toExtend<
      Seed<typeof schema>["run"]
    >();
  });
});
