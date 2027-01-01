import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { createDatabase, MigrationGate, type MigrationGateProps } from "#src/index.ts";
import { Boundary } from "#test/boundary.tsx";
import {
  createDatabaseFolder,
  createFakeConnection,
  openFakeConnection,
} from "#test/fake-connection.ts";
import { BROKEN_FILE, schema } from "#test/fixture/index.ts";
import migrations from "#test/fixture/migrations/migrations.js";

type Props = MigrationGateProps<typeof schema>;

/** The app at a launch: its gate, its error screen and one screen of its own. */
function App({ db, onError, seed }: Pick<Props, "db" | "onError" | "seed">) {
  return (
    <MigrationGate
      db={db}
      migrations={migrations}
      onError={onError}
      renderError={(error) => <p role="alert">{error.message}</p>}
      {...(seed && { seed })}>
      <output />
    </MigrationGate>
  );
}

/** Every file of the database's folder with its bytes, but SQLite's shared memory and an empty log. */
function bytesIn(folder: string): Record<string, string> {
  return Object.fromEntries(
    readdirSync(folder)
      .filter((name) => !name.endsWith("-shm"))
      .map((name) => [name, readFileSync(join(folder, name)).toString("base64")])
      .filter(([, bytes]) => bytes !== ""),
  );
}

/** The file of an app that was stopped, and the log beside it: its last writes, not every page. */
async function filesOfTheApp(): Promise<{ file: Uint8Array; log: Uint8Array }> {
  const { connection, sqlite, folder } = createFakeConnection();
  const { unmount } = render(
    <App db={createDatabase(() => connection, schema)} onError={vi.fn()} />,
  );
  await screen.findByRole("status");
  unmount();
  sqlite.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  const file = readFileSync(join(folder, "app.db"));
  sqlite.exec(`INSERT INTO lists (name) VALUES ('${"Groceries".repeat(1000)}')`);

  return { file, log: readFileSync(join(folder, "app.db-wal")) };
}

describe("MigrationGate over a file that does not open", () => {
  it.each([
    {
      file: "that is no database",
      content: () => Promise.resolve(BROKEN_FILE),
      message: "file is not a database",
    },
    {
      file: "cut in half",
      content: async () => {
        const { file } = await filesOfTheApp();
        return file.subarray(0, file.length / 2);
      },
      message: "database disk image is malformed",
    },
  ])("reports a file $file once, draws the error screen and changes no byte", async (broken) => {
    const { connection, folder, sqlite } = createFakeConnection({
      "app.db": await broken.content(),
    });
    const before = bytesIn(folder);
    const db = createDatabase(() => connection, schema);
    const onError = vi.fn();
    const seed = { storage: { read: () => false, write: vi.fn() }, run: vi.fn() };

    const { rerender } = render(<App db={db} onError={onError} seed={seed} />);
    rerender(<App db={db} onError={onError} seed={seed} />);
    await Promise.resolve();

    expect(screen.getByRole("alert").textContent).toBe(broken.message);
    expect(screen.queryByRole("status")).toBeNull();
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: broken.message }),
      { operation: "open" },
    );
    expect(seed.run).not.toHaveBeenCalled();
    expect(seed.storage.write).not.toHaveBeenCalled();
    expect(sqlite.isOpen).toBe(true);
    expect(bytesIn(folder)).toEqual(before);
  });

  it("reports what `openDatabaseSync` throws", () => {
    const failure = new Error("unable to open database file");
    const db = createDatabase(() => {
      throw failure;
    }, schema);
    const onError = vi.fn();

    render(<App db={db} onError={onError} />);

    expect(screen.getByRole("alert").textContent).toBe("unable to open database file");
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "open" });
  });

  it("reports a damaged page the migrations read, and changes no byte", async () => {
    const { connection, folder, sqlite } = createFakeConnection({
      "app.db": BROKEN_FILE,
      "app.db-wal": (await filesOfTheApp()).log,
    });
    const before = bytesIn(folder);
    const db = createDatabase(() => connection, schema);
    const onError = vi.fn();

    render(<App db={db} onError={onError} />);
    await screen.findByRole("alert");

    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), { operation: "migrate" });
    expect(sqlite.isOpen).toBe(true);
    expect(bytesIn(folder)).toEqual(before);
  });

  it.each([
    { file: "is gone", main: {} },
    { file: "is empty", main: { "app.db": new Uint8Array() } },
    { file: "holds one byte, which SQLite reads as none", main: { "app.db": new Uint8Array(1) } },
  ])("reports a WAL whose database file $file, and touches neither", async ({ main }) => {
    const { log } = await filesOfTheApp();
    const { folder, fileSize } = createDatabaseFolder({ ...main, "app.db-wal": log });
    const before = readdirSync(folder);
    const open = vi.fn(() => openFakeConnection(folder).connection);
    const db = createDatabase(open, schema, { fileSize });
    const onError = vi.fn();

    render(<App db={db} onError={onError} />);
    await Promise.resolve();

    expect(screen.getByRole("alert").textContent).toContain("WAL");
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining("WAL") }),
      { operation: "open" },
    );
    expect(open).not.toHaveBeenCalled();
    expect(readdirSync(folder)).toEqual(before);
    expect(readFileSync(join(folder, "app.db-wal"))).toEqual(log);
  });

  it("hands an onError that throws to the app's error boundary", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const db = createDatabase(() => {
      throw new Error("unable to open database file");
    }, schema);

    render(
      <Boundary>
        <App
          db={db}
          onError={() => {
            throw new Error("The app's reporter failed");
          }}
        />
      </Boundary>,
    );

    expect(screen.getByRole("alert").textContent).toBe("The app's reporter failed");
    vi.mocked(console.error).mockRestore();
  });
});
