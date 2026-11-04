import { render, screen } from "@testing-library/react";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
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

  it("refuses an async seed, whose writes would land after its transaction commits", () => {
    expectTypeOf<(tx: Db<typeof schema>) => Promise<void>>().not.toExtend<
      Seed<typeof schema>["run"]
    >();
  });
});
