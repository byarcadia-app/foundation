import { render, screen } from "@testing-library/react";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { Component, type ReactNode, StrictMode } from "react";
import { describe, expect, expectTypeOf, it, onTestFinished, vi } from "vite-plus/test";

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

/** The app's error boundary: shows the message of what its tree threw. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  override render(): ReactNode {
    if (this.state.error !== undefined) {
      return <output>{this.state.error.message}</output>;
    }
    return this.props.children;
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
        migrations={withMigration("CREATE TABLE `notes` (")}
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
    expect(alert.textContent).toContain("CREATE TABLE `notes` (");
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
          isSeeded: () => seeded,
          markSeeded: () => {
            seeded = true;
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
    const markSeeded = vi.fn();

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(CREATE_NOTES)}
        onError={vi.fn()}
        renderError={() => null}
        seed={{ isSeeded: () => true, markSeeded, run }}>
        <Notes db={db} />
      </MigrationGate>,
    );
    await screen.findByRole("list");

    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(run).not.toHaveBeenCalled();
    expect(markSeeded).not.toHaveBeenCalled();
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
          isSeeded: () => seeded,
          markSeeded: () => {
            seeded = true;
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
          isSeeded: () => false,
          markSeeded: () => {
            throw failure;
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
          isSeeded: () => false,
          markSeeded: () => {
            throw flagFailure;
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
      isSeeded: () => false,
      markSeeded: () => {
        throw new Error("The app's storage refused the write");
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
    { outcome: "fails", statement: "CREATE TABLE `notes` (", role: "alert" },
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
        migrations={withMigration(
          `${CREATE_NOTES}--> statement-breakpoint\nDELETE FROM \`lists\` WHERE \`id\` = 1;`,
        )}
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

  it.each([
    {
      outcome: "a migration that fails before the error screen renders",
      statement: "CREATE TABLE `notes` (",
      role: "alert",
    },
    {
      outcome: "a broken foreign key before the children render",
      statement: `${CREATE_NOTES}--> statement-breakpoint\nDELETE FROM \`lists\` WHERE \`id\` = 1;`,
      role: "list",
    },
  ])("reports $outcome", async ({ statement, role }) => {
    const { db } = await openTestDb(schema, migrationsFolder);
    db.insert(schema.lists).values({ id: 1, name: "Groceries" }).run();
    db.insert(schema.items).values({ listId: 1, title: "Milk" }).run();
    const onError = vi.fn();
    let reportsAtFirstRender: number | undefined;
    const recordReportCount = () => {
      reportsAtFirstRender ??= onError.mock.calls.length;
    };
    function Screen() {
      recordReportCount();

      return <Notes db={db} />;
    }

    render(
      <MigrationGate
        db={db}
        migrations={withMigration(statement)}
        onError={onError}
        renderError={(error) => {
          recordReportCount();

          return <p role="alert">{error.message}</p>;
        }}>
        <Screen />
      </MigrationGate>,
    );
    await screen.findByRole(role);

    expect(reportsAtFirstRender).toBe(1);
  });

  it("reports a failed migration once under StrictMode, whose second effect run skips the migration", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const onError = vi.fn();

    render(
      <StrictMode>
        <MigrationGate
          db={db}
          migrations={withMigration("CREATE TABLE `notes` (")}
          onError={onError}
          renderError={(error) => <p role="alert">{error.message}</p>}>
          <Notes db={db} />
        </MigrationGate>
      </StrictMode>,
    );
    await screen.findByRole("alert");

    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), { operation: "migrate" });
  });

  it("hands a throw of the app's onError to the app's error boundary", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const failure = new Error("The app's reporter failed");
    // React logs the error its boundary caught.
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => {
      consoleError.mockRestore();
    });

    render(
      <ErrorBoundary>
        <MigrationGate
          db={db}
          migrations={withMigration("CREATE TABLE `notes` (")}
          onError={() => {
            throw failure;
          }}
          renderError={(error) => <p role="alert">{error.message}</p>}>
          <Notes db={db} />
        </MigrationGate>
      </ErrorBoundary>,
    );

    expect((await screen.findByRole("status")).textContent).toBe(failure.message);
  });

  it("refuses an async seed, whose writes would land after its transaction commits", () => {
    expectTypeOf<(tx: Db<typeof schema>) => Promise<void>>().not.toExtend<
      Seed<typeof schema>["run"]
    >();
  });
});
