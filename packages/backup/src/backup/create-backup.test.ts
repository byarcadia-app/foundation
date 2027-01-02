import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import {
  type BackupFile,
  type BackupState,
  CopiesNotListedError,
  createBackup,
} from "#src/index.ts";
import { copyRows, TestConnection } from "#test/test-connection.ts";

const SCHEMA = 200;
const migrations = { journal: { entries: [{ when: 100 }, { when: SCHEMA }] } };

/** What stays on the phone when the app goes: its database, the files beside it and the state. */
type Phone = {
  connection: TestConnection;
  named: Map<string, TestConnection>;
  state: () => BackupState;
};

type SetUp = {
  schema?: number;
  state?: Partial<BackupState>;
  emptyTables?: string[];
  leaveOut?: (copy: TestConnection) => Promise<void>;
  prepare?: (copy: TestConnection) => Promise<void>;
  isEmpty?: () => boolean;
  newestAt?: () => number | null;
  /** The phone of an app that was closed, for its next launch. */
  phone?: Phone;
};

function createDatabase(schema: number): TestConnection {
  const connection = new TestConnection(join(directory, `${databases++}.db`));
  connection.raw.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE __drizzle_migrations (created_at NUMERIC);
    INSERT INTO __drizzle_migrations VALUES (${schema});
    CREATE TABLE notes (body TEXT);
    INSERT INTO notes VALUES ('first');
    CREATE TABLE "raw ""data""" (id INTEGER PRIMARY KEY AUTOINCREMENT, note TEXT);
    CREATE INDEX raw_note ON "raw ""data""" (note);
    INSERT INTO "raw ""data""" (note) VALUES ('kept on the device');
  `);
  return connection;
}

function setUp({
  schema = SCHEMA,
  state = {},
  emptyTables = [],
  leaveOut,
  prepare = async () => {},
  isEmpty,
  newestAt = () => null,
  phone,
}: SetUp = {}) {
  const connection = phone?.connection ?? createDatabase(schema);
  let stored: BackupState = {
    isEnabled: true,
    installId: null,
    savedAt: null,
    isPending: false,
    canUndoRestore: false,
    restoreId: null,
    unfinishedUndo: null,
    ...phone?.state(),
    ...state,
  };
  let isClosed = false;
  const named = phone?.named ?? new Map<string, TestConnection>();
  const copyDatabase = vi.fn<typeof copyRows>(copyRows);
  const sqlite = {
    openDatabaseAsync: async (name: string, options?: { useNewConnection: boolean }) => {
      if (options?.useNewConnection === true) {
        return new TestConnection(name);
      }
      const database = named.get(name) ?? new TestConnection();
      database.isOpen = true;
      named.set(name, database);
      return database;
    },
    // As the native one: it refuses a file that is not there, and one that is open.
    deleteDatabaseAsync: async (name: string) => {
      if (named.get(name)?.isOpen !== false) {
        throw new Error(`cannot delete ${name}`);
      }
      named.delete(name);
    },
    deserializeDatabaseAsync: async (bytes: Uint8Array) => {
      const database = new TestConnection();
      database.raw.deserialize(bytes);
      return database;
    },
    backupDatabaseSync: ({
      sourceDatabase,
      destDatabase,
    }: {
      sourceDatabase: TestConnection;
      destDatabase: TestConnection;
    }) => copyDatabase(sourceDatabase, destDatabase),
  };
  const listeners = new Set<(status: string) => void>();
  const isBusy = vi.fn<() => boolean>(() => false);
  const onRestored = vi.fn<(from: "copy" | "undo") => void>();
  const onError = vi.fn<(cause: unknown, context: { operation: string }) => void>();
  const backup = createBackup({
    connection,
    sqlite,
    cloud,
    migrations,
    emptyTables,
    ...(leaveOut === undefined ? {} : { leaveOut }),
    prepare,
    isBusy,
    ...(isEmpty === undefined ? {} : { isEmpty }),
    newestAt,
    storage: {
      read: () => stored,
      write: (next) => {
        // A closed app writes nothing more.
        if (!isClosed) {
          stored = next;
        }
      },
    },
    appState: {
      addEventListener: (_type, listener) => {
        listeners.add(listener);
        return { remove: () => listeners.delete(listener) };
      },
    },
    onRestored,
    onError,
  });
  return {
    backup,
    connection,
    named,
    copyDatabase,
    /** Closes the app in the middle of what it does: all that follows comes to nothing. */
    close: (): never => {
      isClosed = true;
      throw new Error("the app was closed");
    },
    isBusy,
    onRestored,
    onError,
    undoDatabases: () => [...named.keys()],
    rawRows: () => connection.raw.prepare('SELECT note FROM "raw ""data"""').all().length,
    state: () => stored,
    write: (body: string) => connection.raw.exec(`INSERT INTO notes VALUES ('${body}')`),
    notes: () =>
      connection.raw
        .prepare("SELECT body FROM notes")
        .all()
        .map(({ body }) => body),
    /** Moves the app to a status, and waits for the save it may start. */
    move: async (status: string) => {
      for (const listener of listeners) {
        listener(status);
      }
      await vi.advanceTimersByTimeAsync(1000);
    },
  };
}

const files = new Map<string, Uint8Array>();
const cloud = {
  isCloudAvailable: vi.fn<() => Promise<boolean>>(),
  readdir: vi.fn<() => Promise<string[]>>(),
  readFile: vi.fn<(path: string) => Promise<Uint8Array>>(),
  writeFile: vi.fn<(path: string, bytes: Uint8Array) => Promise<void>>(),
  unlink: vi.fn<(path: string) => Promise<void>>(),
};
let directory = "";
let databases = 0;

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000, toFake: ["Date", "setTimeout"] });
  directory = mkdtempSync(join(tmpdir(), "backup-"));
  files.clear();
  cloud.isCloudAvailable.mockReset().mockResolvedValue(true);
  cloud.readdir
    .mockReset()
    .mockImplementation(async () => [
      "Documents",
      ...[...files.keys()].map((path) => path.slice(1)),
    ]);
  cloud.readFile
    .mockReset()
    .mockImplementation(async (path) => files.get(path) ?? Promise.reject(new Error("not found")));
  cloud.writeFile.mockReset().mockImplementation(async (path, bytes) => {
    files.set(path, bytes);
  });
  cloud.unlink.mockReset().mockImplementation(async (path) => {
    files.delete(path);
  });
});

afterEach(() => {
  vi.useRealTimers();
  rmSync(directory, { recursive: true });
});

async function newest(app: ReturnType<typeof setUp>): Promise<BackupFile> {
  const found = await app.backup.find();
  const [first] = found.kind === "found" ? found.backups : [];
  if (first === undefined) {
    throw new Error("no copy in the cloud");
  }
  return first;
}

/** Restores for a person who agreed to lose the rows as they are at this moment. */
function restore(app: ReturnType<typeof setUp>, copy: BackupFile) {
  return app.backup.restore(copy, app.backup.changeCount());
}

describe("save", () => {
  it("saves nothing before the person turned the backup on", async () => {
    for (const isEnabled of [null, false]) {
      expect(await setUp({ state: { isEnabled } }).backup.save()).toEqual({ kind: "off" });
    }
    expect(files.size).toBe(0);
  });

  it("keeps the last two copies of this install, and every copy of another", async () => {
    const phone = setUp();
    const tablet = setUp();
    await tablet.backup.save();
    for (let count = 0; count < 3; count += 1) {
      vi.advanceTimersByTime(1000);
      await phone.backup.save();
    }
    const found = await phone.backup.find();
    const owners = found.kind === "found" ? found.backups.map(({ installId }) => installId) : [];
    expect(owners).toEqual([
      phone.state().installId,
      phone.state().installId,
      tablet.state().installId,
    ]);
  });

  it("tries again at the next launch when the cloud was out of reach", async () => {
    cloud.isCloudAvailable.mockResolvedValue(false);
    const app = setUp();
    expect(await app.backup.save()).toEqual({ kind: "unavailable" });
    cloud.isCloudAvailable.mockResolvedValue(true);

    const relaunched = setUp({ state: app.state() });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(files.size).toBe(1);
    expect(relaunched.state().isPending).toBe(false);
  });

  it("still counts as saved when an old copy cannot be deleted", async () => {
    const app = setUp();
    cloud.unlink.mockRejectedValue(new Error("offline"));
    for (let count = 0; count < 3; count += 1) {
      vi.advanceTimersByTime(1000);
      expect((await app.backup.save()).kind).toBe("saved");
    }
    expect(app.onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), { operation: "prune" });
  });
});

describe("a change no copy holds yet", () => {
  it("is copied at the next launch when it came as the app closed in the background", async () => {
    const app = setUp();
    await app.backup.save();
    app.backup.start();
    app.isBusy.mockReturnValue(true);
    await app.move("background");
    app.write("a note written behind the lock screen");
    vi.advanceTimersByTime(1000);

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(files.size).toBe(2);
    expect(relaunched.state().isPending).toBe(false);
  });

  it("is copied once the switch is on again, even after a launch", async () => {
    const app = setUp();
    await app.backup.save();
    app.backup.start();
    app.backup.setEnabled(false);
    app.write("while it was off");
    await app.move("background");

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(files.size).toBe(1);
    relaunched.backup.setEnabled(true);
    await relaunched.move("background");
    expect(files.size).toBe(2);
  });

  it("is copied at the next launch when the app crashed after it", async () => {
    const app = setUp();
    await app.backup.save();
    app.write("a note written just before the crash");
    const newestAt = Date.now() + 500;
    vi.advanceTimersByTime(1000);

    const relaunched = setUp({ phone: app, newestAt: () => newestAt });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(files.size).toBe(2);

    const again = setUp({ phone: relaunched, newestAt: () => newestAt });
    again.backup.start();
    await again.move("active");
    expect(cloud.writeFile).toHaveBeenCalledTimes(2);
  });

  it("stays to be copied when it came during a copy", async () => {
    const app = setUp();
    cloud.writeFile.mockImplementationOnce(async (path, bytes) => {
      app.write("meanwhile");
      files.set(path, bytes);
    });
    expect((await app.backup.save()).kind).toBe("saved");
    expect(app.state().isPending).toBe(true);
  });
});

/** What `database` hands out when the file could not be opened: no row, and a throw for the rest. */
class RefusingConnection extends TestConnection {
  readonly #refuse = (): never => {
    throw new Error("unable to open database file");
  };
  override getFirstSync = () => null;
  override execSync = this.#refuse;
  override getAllAsync = this.#refuse;
  override serializeAsync = this.#refuse;
}

/** A connection to a file of the app, damaged by `damage`. */
function openDamaged(damage: (bytes: Buffer) => void): TestConnection {
  const connection = createDatabase(SCHEMA);
  connection.raw.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  connection.raw.close();
  const bytes = readFileSync(connection.databasePath);
  damage(bytes);
  writeFileSync(connection.databasePath, bytes);
  return new TestConnection(connection.databasePath);
}

describe.each([
  { file: "that could not be opened", open: () => new RefusingConnection() },
  {
    file: "that is no database",
    open: () => {
      const path = join(directory, "broken.db");
      writeFileSync(path, "no database, and longer than the header of one".repeat(100));
      return new TestConnection(path);
    },
  },
  {
    file: "with a good header over a lost first page",
    open: () => openDamaged((bytes) => bytes.fill(0, 100, 4096)),
  },
  {
    file: "with a schema SQLite cannot read",
    open: () => openDamaged((bytes) => bytes.write("CREATE?TABLE", bytes.indexOf("CREATE TABLE"))),
  },
])("over a file $file", ({ open }) => {
  /** The next launch of an app that was fine, with its database file broken since. */
  const relaunch = (app: ReturnType<typeof setUp>, state: Partial<BackupState> = {}) =>
    setUp({ phone: { connection: open(), named: app.named, state: app.state }, state });

  it("saves, restores and undoes nothing, and says it is busy", async () => {
    const old = setUp();
    await old.backup.save();
    const copy = await newest(old);
    await restore(old, copy);
    cloud.writeFile.mockClear();

    const app = relaunch(old);

    expect(await app.backup.save()).toEqual({ kind: "busy" });
    expect(await restore(app, copy)).toEqual({ kind: "busy" });
    expect(await app.backup.undoRestore()).toEqual({ kind: "busy" });
    expect(cloud.writeFile).not.toHaveBeenCalled();
    expect(app.copyDatabase).not.toHaveBeenCalled();
    expect(app.onError).not.toHaveBeenCalled();
  });

  it("leaves what a restore kept and the choice as they are at a launch", async () => {
    const old = setUp();
    await old.backup.save();
    await restore(old, await newest(old));
    const app = relaunch(old, { restoreId: 7 });
    const before = app.state();

    const stop = app.backup.start();
    await app.move("background");
    stop();

    expect(app.undoDatabases()).toEqual(old.undoDatabases());
    expect(app.state()).toEqual(before);
    expect(files.size).toBe(1);
    expect(app.onRestored).not.toHaveBeenCalled();
    expect(app.onError).not.toHaveBeenCalled();
  });

  it("still lists the copies, and deletes them and what an undo holds", async () => {
    const old = setUp();
    await old.backup.save();
    await restore(old, await newest(old));
    const app = relaunch(old);

    expect((await newest(app)).installId).toBe(old.state().installId);
    await app.backup.forgetData();
    expect(app.undoDatabases()).toEqual([]);
    expect(await app.backup.deleteAll()).toEqual({ kind: "deleted" });
    expect(files.size).toBe(0);
    expect(app.state().isEnabled).toBe(false);
  });
});

describe("isEmpty", () => {
  it("counts no row of the migrations, of SQLite itself or of a table a copy holds empty", async () => {
    const app = setUp({ emptyTables: ['raw "data"'] });
    app.connection.raw.exec(`
      DELETE FROM notes;
      CREATE VIRTUAL TABLE found USING fts5(body);
      CREATE VIEW all_notes AS SELECT 'no row of a table' AS body;
    `);

    expect(await app.backup.save()).toEqual({ kind: "empty" });
    expect(files.size).toBe(0);
  });

  it("counts a row of any other table", async () => {
    const app = setUp();
    app.connection.raw.exec("DELETE FROM notes");

    expect((await app.backup.save()).kind).toBe("saved");
  });

  it("counts a row that only a full-text table holds", async () => {
    const app = setUp();
    app.connection.raw.exec(`
      DELETE FROM notes;
      DELETE FROM "raw ""data""";
      CREATE VIRTUAL TABLE found USING fts5(body);
      INSERT INTO found VALUES ('written by the person');
    `);

    expect((await app.backup.save()).kind).toBe("saved");
  });

  it("is the app's own answer where it gives one", async () => {
    const app = setUp({ isEmpty: () => false, emptyTables: ["notes", 'raw "data"'] });

    expect((await app.backup.save()).kind).toBe("saved");
  });

  it("puts no empty copy over the one to bring back in a new install", async () => {
    const old = setUp();
    await old.backup.save();
    vi.advanceTimersByTime(1000);
    const fresh = setUp({ isEmpty: () => true });
    fresh.backup.start();
    await fresh.move("background");

    expect(await fresh.backup.save()).toEqual({ kind: "empty" });
    expect((await newest(fresh)).installId).toBe(old.state().installId);
  });
});

describe("emptyTables", () => {
  it("leaves their rows out of the copy, and keeps the rest and the schema", async () => {
    const old = setUp({ emptyTables: ['raw "data"'] });
    old.write("second");
    await old.backup.save();
    expect(old.rawRows()).toBe(1);

    const fresh = setUp();
    expect(await restore(fresh, await newest(fresh))).toEqual({ kind: "restored" });
    expect(fresh.notes()).toEqual(["first", "second"]);
    expect(fresh.rawRows()).toBe(0);
    expect(
      fresh.connection.getFirstSync("SELECT name FROM sqlite_master WHERE type = 'index'"),
    ).toEqual({ name: "raw_note" });
  });
});

describe("leaveOut", () => {
  it("keeps what it deletes out of the bytes of the copy, and in the app", async () => {
    const app = setUp({
      leaveOut: (copy) => copy.execAsync("DELETE FROM notes WHERE body LIKE 'deleted%'"),
    });
    app.write("deleted, and can still come back");
    await app.backup.save();

    const bytes = Buffer.from(await cloud.readFile((await newest(app)).path));
    expect(bytes.includes("first")).toBe(true);
    expect(bytes.includes("deleted")).toBe(false);
    expect(app.notes()).toEqual(["first", "deleted, and can still come back"]);
  });

  it("saves nothing when it throws", async () => {
    const app = setUp({ leaveOut: () => Promise.reject(new Error("locked")) });
    await expect(app.backup.save()).rejects.toThrow("locked");
    expect(files.size).toBe(0);
    expect(app.state().isPending).toBe(true);
  });
});

describe("isBusy", () => {
  it("saves and restores nothing meanwhile, and saves the rows after", async () => {
    const app = setUp();
    await app.backup.save();
    app.write("second");
    app.backup.start();
    app.isBusy.mockReturnValue(true);
    await app.move("background");
    expect(files.size).toBe(1);
    expect(await app.backup.save()).toEqual({ kind: "busy" });
    expect(await restore(app, await newest(app))).toEqual({ kind: "busy" });
    expect(app.notes()).toEqual(["first", "second"]);

    app.isBusy.mockReturnValue(false);
    await app.move("background");
    expect(files.size).toBe(2);
  });

  it("drops a copy that was read as the app became busy", async () => {
    const app = setUp();
    app.isBusy.mockReturnValueOnce(false).mockReturnValue(true);
    expect(await app.backup.save()).toEqual({ kind: "busy" });
    expect(files.size).toBe(0);
  });
});

describe("start", () => {
  it("saves in the background only when a row changed since the last copy", async () => {
    const app = setUp();
    app.backup.start();
    await app.move("background");
    await app.move("background");
    expect(cloud.writeFile).toHaveBeenCalledTimes(1);

    app.write("second");
    await app.move("inactive");
    expect(cloud.writeFile).toHaveBeenCalledTimes(1);
    await app.move("background");
    await app.move("background");
    expect(cloud.writeFile).toHaveBeenCalledTimes(2);
  });

  it("reports a failed save and saves the same rows next time", async () => {
    const app = setUp();
    app.backup.start();
    cloud.writeFile.mockRejectedValueOnce(new Error("full"));
    await app.move("background");
    expect(app.onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), { operation: "save" });
    await app.move("background");
    expect(files.size).toBe(1);
  });

  it("stops", async () => {
    const app = setUp();
    app.backup.start()();
    await app.move("background");
    expect(files.size).toBe(0);
  });
});

describe("restore", () => {
  it("brings the rows back in a new install, and turns the backup on", async () => {
    const old = setUp();
    old.write("second");
    await old.backup.save();

    const fresh = setUp({ state: { isEnabled: null } });
    expect(await restore(fresh, await newest(fresh))).toEqual({ kind: "restored" });
    expect(fresh.notes()).toEqual(["first", "second"]);
    expect(fresh.state().isEnabled).toBe(true);
    expect(fresh.onRestored).toHaveBeenCalledOnce();
  });

  it("takes a copy of an older schema, for the app's migrations to bring up", async () => {
    await setUp({ schema: 100 }).backup.save();
    const app = setUp();
    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
  });

  it("refuses a copy of a newer schema, by its name and by its rows", async () => {
    await setUp({ schema: 300 }).backup.save();
    const app = setUp();
    const copy = await newest(app);
    expect(await restore(app, copy)).toEqual({ kind: "newer" });
    expect(await restore(app, { ...copy, schemaVersion: SCHEMA })).toEqual({ kind: "newer" });
    expect(app.onRestored).not.toHaveBeenCalled();
  });

  it("refuses a damaged copy and keeps the data", async () => {
    const app = setUp();
    await app.backup.save();
    const copy = await newest(app);
    const bytes = files.get(copy.path) ?? new Uint8Array();
    for (const damaged of [new Uint8Array(200), bytes.slice(0, 50), bytes.slice(0, 5000)]) {
      files.set(copy.path, damaged);
      expect(await restore(app, copy)).toEqual({ kind: "unreadable" });
    }
    expect(app.notes()).toEqual(["first"]);
    expect(app.state().canUndoRestore).toBe(false);
  });

  it("stays restored when the app's onRestored throws, and no launch calls it again", async () => {
    const app = setUp();
    await app.backup.save();
    app.onRestored.mockImplementation(() => {
      throw new Error("app");
    });
    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
    expect(app.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "restored" });

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.onRestored).not.toHaveBeenCalled();
  });
});

describe("undoRestore", () => {
  it("puts back the rows from before the restore, once", async () => {
    await setUp().backup.save();
    const app = setUp();
    app.write("mine");
    await restore(app, await newest(app));
    expect(app.notes()).toEqual(["first"]);

    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.onRestored.mock.calls).toEqual([["copy"], ["undo"]]);
    expect(app.notes()).toEqual(["first", "mine"]);
    expect(await app.backup.undoRestore()).toEqual({ kind: "none" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });

  it.each([null, false, true])("returns the switch to %s", async (isEnabled) => {
    await setUp().backup.save();
    const app = setUp({ state: { isEnabled } });
    await restore(app, await newest(app));

    await app.backup.undoRestore();
    expect(app.state().isEnabled).toBe(isEnabled);
  });

  it("leaves the rows alone while the app is busy", async () => {
    await setUp().backup.save();
    const app = setUp();
    await restore(app, await newest(app));
    app.write("a note being written");
    app.isBusy.mockReturnValue(true);

    expect(await app.backup.undoRestore()).toEqual({ kind: "busy" });
    expect(app.notes()).toEqual(["first", "a note being written"]);
  });

  it("takes no row written since the restore before the person agreed", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    app.write("a note since");
    expect(await app.backup.undoRestore()).toEqual({ kind: "changed" });
    expect(app.notes()).toEqual(["first", "a note since"]);

    expect(await app.backup.undoRestore(app.backup.changeCount())).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });

  it("can still be undone after the app was busy", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    app.isBusy.mockReturnValueOnce(true);
    expect(await app.backup.undoRestore()).toEqual({ kind: "busy" });
    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });

  it("keeps the restored rows, and can be tried again, when SQLite copies nothing", async () => {
    await setUp().backup.save();
    const app = setUp();
    app.write("mine");
    await restore(app, await newest(app));
    app.copyDatabase.mockImplementationOnce(() => {});

    await expect(app.backup.undoRestore()).rejects.toThrow("SQLite");
    expect(app.notes()).toEqual(["first"]);
    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });
});

/** An app with a row of its own, and a copy of another install to bring back. */
async function withOwnRows(options: SetUp = {}) {
  await setUp().backup.save();
  const app = setUp({ state: { isEnabled: null }, ...options });
  app.write("mine");
  return { app, copy: await newest(app) };
}

function expectUntouched(app: ReturnType<typeof setUp>) {
  expect(app.notes()).toEqual(["first", "mine"]);
  expect(app.state()).toMatchObject({
    isEnabled: null,
    canUndoRestore: false,
    restoreId: null,
  });
  expect(app.undoDatabases()).toEqual([]);
  expect(app.onRestored).not.toHaveBeenCalled();
}

describe("a restore that fails", () => {
  it("replaces nothing when the undo could not be kept", async () => {
    const { app, copy } = await withOwnRows();
    app.copyDatabase.mockImplementationOnce(() => {});

    await expect(restore(app, copy)).rejects.toThrow("SQLite");
    expect(app.copyDatabase).toHaveBeenCalledOnce();
    expectUntouched(app);
  });

  it("tells of a replacement SQLite left undone", async () => {
    const { app, copy } = await withOwnRows();
    app.copyDatabase.mockImplementationOnce(copyRows).mockImplementationOnce(() => {});

    await expect(restore(app, copy)).rejects.toThrow("SQLite");
    expectUntouched(app);
  });

  it("keeps the rows when the copy cannot be downloaded", async () => {
    const { app, copy } = await withOwnRows();
    cloud.readFile.mockRejectedValue(new Error("offline"));

    await expect(restore(app, copy)).rejects.toThrow("offline");
    expectUntouched(app);
  });

  it("keeps the rows when the app cannot use the copy", async () => {
    const { app, copy } = await withOwnRows({
      prepare: async () => {
        throw new Error("a row nobody can read");
      },
    });

    expect(await restore(app, copy)).toEqual({ kind: "unreadable" });
    expect(app.onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
      operation: "prepare",
    });
    expectUntouched(app);
  });

  it("keeps what the app began while the copy was on its way", async () => {
    const { app, copy } = await withOwnRows();
    cloud.readFile.mockImplementation(async (path) => {
      app.isBusy.mockReturnValue(true);
      return files.get(path) ?? new Uint8Array();
    });

    expect(await restore(app, copy)).toEqual({ kind: "busy" });
    expectUntouched(app);
  });
});

it("brings an older copy up to the schema of the app before it replaces the rows", async () => {
  await setUp({ schema: 100 }).backup.save();
  const app = setUp({
    prepare: async (copy) => copy.execSync("ALTER TABLE notes ADD COLUMN author TEXT"),
  });
  await restore(app, await newest(app));

  expect(app.connection.raw.prepare("SELECT author FROM notes").all()).toHaveLength(1);
});

describe("a reinstall that wrote before the old data came back", () => {
  it("brings back the copy of the older install, and undo gives the one row again", async () => {
    const old = setUp();
    old.write("weeks of notes");
    await old.backup.save();
    vi.advanceTimersByTime(1000);
    const app = setUp();
    app.connection.raw.exec("DELETE FROM notes");
    app.write("the one since");
    await app.backup.save();

    const found = await app.backup.find();
    const copies = found.kind === "found" ? found.backups : [];
    expect(copies.map(({ installId }) => installId)).toEqual([
      app.state().installId,
      old.state().installId,
    ]);
    const older = copies.find(({ installId }) => installId === old.state().installId);
    if (older === undefined) {
      throw new Error("the copy of the older install is missing");
    }

    expect(await restore(app, older)).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "weeks of notes"]);
    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["the one since"]);
  });
});

describe("the switch after a restore", () => {
  it.each([
    { chosen: null, after: true },
    { chosen: false, after: false },
    { chosen: true, after: true },
  ])("is $after when the person had chosen $chosen", async ({ chosen, after }) => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: chosen } });

    expect(await restore(app, copy)).toEqual({ kind: "restored" });
    expect(app.state().isEnabled).toBe(after);
  });

  it("stays off through undo when the copies were deleted in between", async () => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: true } });
    await restore(app, copy);
    await app.backup.deleteAll();

    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.state().isEnabled).toBe(false);
  });

  it("stays as the person set it in between, through undo", async () => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: true } });
    await restore(app, copy);
    app.backup.setEnabled(false);

    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.state().isEnabled).toBe(false);
  });
});

describe("rows the person did not agree to lose", () => {
  it("stay when they came while the copy was on its way", async () => {
    const { app, copy } = await withOwnRows();
    cloud.readFile.mockImplementation(async (path) => {
      app.write("a note of these minutes");
      return files.get(path) ?? new Uint8Array();
    });

    expect(await restore(app, copy)).toEqual({ kind: "changed" });
    expect(app.notes()).toEqual(["first", "mine", "a note of these minutes"]);
    expect(app.onRestored).not.toHaveBeenCalled();
    expect(app.undoDatabases()).toEqual([]);
  });

  it("stay when they came before a second try", async () => {
    const { app, copy } = await withOwnRows();
    const agreed = app.backup.changeCount();
    cloud.readFile.mockRejectedValueOnce(new Error("offline"));
    await expect(app.backup.restore(copy, agreed)).rejects.toThrow("offline");
    app.write("a note since");

    expect(await app.backup.restore(copy, agreed)).toEqual({ kind: "changed" });
    expect(app.notes()).toEqual(["first", "mine", "a note since"]);
    expect(await restore(app, copy)).toEqual({ kind: "restored" });
  });

  it("stay behind undo when one question was answered twice", async () => {
    const { app, copy } = await withOwnRows();
    const agreed = app.backup.changeCount();
    const answers = [app.backup.restore(copy, agreed), app.backup.restore(copy, agreed)];

    expect(await Promise.all(answers)).toEqual([{ kind: "restored" }, { kind: "changed" }]);
    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });

  it("come back when undo was asked for while another copy was on its way", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    const second = restore(app, copy);
    const undo = app.backup.undoRestore();

    expect(await second).toEqual({ kind: "busy" });
    expect(await undo).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
    expect(await restore(app, copy)).toEqual({ kind: "restored" });
  });

  it("stay behind undo when the next restore could not write its own", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    app.copyDatabase.mockImplementationOnce(() => {});
    await expect(restore(app, copy)).rejects.toThrow("SQLite");

    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.notes()).toEqual(["first", "mine"]);
  });

  it("leave the switch as it was before the first of two answers", async () => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: null } });
    const agreed = app.backup.changeCount();
    await app.backup.restore(copy, agreed);
    await app.backup.restore(copy, agreed);

    await app.backup.undoRestore();
    expect(app.state().isEnabled).toBeNull();
  });
});

/** The next launch of a phone, once it has settled what the app closed in. */
async function launch(
  phone: Phone,
  beforeStart: (app: ReturnType<typeof setUp>) => void = () => {},
) {
  const app = setUp({ phone });
  beforeStart(app);
  app.backup.start();
  await app.move("active");
  return app;
}

/** Closes the app in an undo, and gives its next launch. */
async function closeInUndo(close: (app: ReturnType<typeof setUp>) => void, options: SetUp = {}) {
  const { app, copy } = await withOwnRows(options);
  await restore(app, copy);
  close(app);
  // A close inside `onRestored` is caught as its throw is, so the undo may still answer.
  await app.backup.undoRestore().catch(() => {});
  const relaunched = await launch(app);
  expect(relaunched.onError).not.toHaveBeenCalled();
  expect(relaunched.undoDatabases()).toEqual([]);
  return relaunched;
}

/** Closes the app once the rows of the undo are back, before anything follows them. */
function closeAfterTheRows(app: ReturnType<typeof setUp>) {
  app.copyDatabase.mockImplementationOnce((from, to) => {
    copyRows(from, to);
    app.close();
  });
}

describe("an app closed in the middle of an undo", () => {
  it("has the restored rows when it closed before they were replaced", async () => {
    const relaunched = await closeInUndo((app) =>
      app.copyDatabase.mockImplementationOnce(app.close),
    );
    expect(relaunched.notes()).toEqual(["first"]);
    expect(relaunched.onRestored).not.toHaveBeenCalled();
    expect(relaunched.state()).toMatchObject({ isEnabled: true, unfinishedUndo: null });
  });

  it("has the rows from before the restore when it closed after", async () => {
    const relaunched = await closeInUndo(closeAfterTheRows);
    expect(relaunched.notes()).toEqual(["first", "mine"]);
    expect(relaunched.onRestored.mock.calls).toEqual([["undo"]]);
    expect(relaunched.state()).toMatchObject({ isPending: true, unfinishedUndo: null });
  });

  it("calls onRestored again when it closed before onRestored returned", async () => {
    const relaunched = await closeInUndo((app) => app.onRestored.mockImplementationOnce(app.close));
    expect(relaunched.notes()).toEqual(["first", "mine"]);
    expect(relaunched.onRestored.mock.calls).toEqual([["undo"]]);
    expect((await launch(relaunched)).onRestored).not.toHaveBeenCalled();
  });

  it.each([null, false, true])(
    "leaves the switch at %s, as the undo would have",
    async (isEnabled) => {
      const relaunched = await closeInUndo(closeAfterTheRows, { state: { isEnabled } });
      expect(relaunched.state().isEnabled).toBe(isEnabled);
    },
  );

  it("reports a throw from onRestored, and no launch calls it", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    app.onRestored.mockImplementation(appDown);
    expect(await app.backup.undoRestore()).toEqual({ kind: "restored" });
    expect(app.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "restored" });
    expect((await launch(app)).onRestored).not.toHaveBeenCalled();
  });

  it("reports a throw from the onRestored it calls at a launch, and calls it no more", async () => {
    const { app, copy } = await withOwnRows();
    await restore(app, copy);
    app.onRestored.mockImplementationOnce(app.close);
    await app.backup.undoRestore();

    const relaunched = await launch(app, (next) => next.onRestored.mockImplementation(appDown));
    expect(relaunched.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "restored" });
    expect((await launch(relaunched)).onRestored).not.toHaveBeenCalled();
  });

  it.each<[string, (app: ReturnType<typeof setUp>) => void]>([
    ["setEnabled(false)", (app) => app.backup.setEnabled(false)],
    ["deleteAll", (app) => void app.backup.deleteAll()],
    ["forgetData", (app) => void app.backup.forgetData()],
  ])("keeps the switch off after %s, made before the undo is finished", async (_, turnOff) => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: true } });
    await restore(app, copy);
    closeAfterTheRows(app);
    await app.backup.undoRestore().catch(() => {});

    const relaunched = await launch(app, turnOff);
    expect(relaunched.state().isEnabled).toBe(false);
    expect(relaunched.onRestored.mock.calls).toEqual([["undo"]]);
  });
});

describe("an app closed in the middle of a restore", () => {
  it("has the restored rows at the next launch, with all that follows a restore", async () => {
    await setUp().backup.save();
    const app = setUp({ state: { isEnabled: null } });
    app.write("mine");
    app.copyDatabase.mockImplementationOnce(copyRows).mockImplementationOnce((from, to) => {
      copyRows(from, to);
      app.close();
    });
    await expect(restore(app, await newest(app))).rejects.toThrow("closed");
    expect(app.onRestored).not.toHaveBeenCalled();

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.notes()).toEqual(["first"]);
    expect(relaunched.onRestored).toHaveBeenCalledOnce();
    expect(relaunched.state()).toMatchObject({ isEnabled: true, restoreId: null });
    expect(relaunched.undoDatabases()).toEqual([]);
  });

  it("calls onRestored again when it closed before onRestored returned", async () => {
    const { app, copy } = await withOwnRows();
    app.onRestored.mockImplementationOnce(app.close);
    await restore(app, copy);

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.onRestored.mock.calls).toEqual([["copy"]]);
    expect(relaunched.notes()).toEqual(["first"]);
  });

  it("reports a throw from the onRestored it calls at a launch, and calls it no more", async () => {
    const { app, copy } = await withOwnRows();
    app.onRestored.mockImplementationOnce(app.close);
    await restore(app, copy);

    const relaunched = setUp({ phone: app });
    relaunched.onRestored.mockImplementation(appDown);
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "restored" });

    const later = setUp({ phone: relaunched });
    later.backup.start();
    await later.move("active");
    expect(later.onRestored).not.toHaveBeenCalled();
  });

  it("keeps the switch off at the next launch when the person had turned it off", async () => {
    const { app, copy } = await withOwnRows({ state: { isEnabled: false } });
    app.copyDatabase.mockImplementationOnce(copyRows).mockImplementationOnce((from, to) => {
      copyRows(from, to);
      app.close();
    });
    await expect(restore(app, copy)).rejects.toThrow("closed");

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.notes()).toEqual(["first"]);
    expect(relaunched.state()).toMatchObject({ isEnabled: false, restoreId: null });
  });

  it("has its own rows when it closed before they were replaced", async () => {
    await setUp().backup.save();
    const app = setUp({ state: { isEnabled: null } });
    app.write("mine");
    app.copyDatabase.mockImplementationOnce(copyRows).mockImplementationOnce(app.close);
    await expect(restore(app, await newest(app))).rejects.toThrow("closed");

    const relaunched = setUp({ phone: app });
    relaunched.backup.start();
    await relaunched.move("active");
    expect(relaunched.notes()).toEqual(["first", "mine"]);
    expect(relaunched.onRestored).not.toHaveBeenCalled();
    expect(relaunched.state()).toMatchObject({
      isEnabled: null,
      canUndoRestore: false,
      restoreId: null,
    });
    expect(relaunched.undoDatabases()).toEqual([]);
  });
});

it("ends the undo at the next launch, and deletes its file", async () => {
  await setUp().backup.save();
  const app = setUp();
  await restore(app, await newest(app));
  expect(app.undoDatabases()).toHaveLength(1);
  app.backup.start();
  await app.move("active");
  expect(app.undoDatabases()).toEqual([]);
  expect(await app.backup.undoRestore()).toEqual({ kind: "none" });
  expect(app.onError).not.toHaveBeenCalled();
});

it("ends an undo whose file never came to be", async () => {
  const app = setUp({ state: { canUndoRestore: true } });
  app.backup.start();
  await app.move("active");
  expect(app.onError).not.toHaveBeenCalled();
  expect(app.state().canUndoRestore).toBe(false);
});

describe("forgetData", () => {
  it("turns the backup off at once, and deletes the undo with the old rows", async () => {
    await setUp().backup.save();
    const app = setUp();
    await restore(app, await newest(app));
    const forgotten = app.backup.forgetData();
    expect(app.state()).toMatchObject({ isEnabled: false, isPending: false });

    await forgotten;
    expect(app.undoDatabases()).toEqual([]);
    expect(await app.backup.undoRestore()).toEqual({ kind: "none" });
  });

  it("ends a restore that still waits for the cloud", async () => {
    await setUp().backup.save();
    const app = setUp();
    const copy = await newest(app);
    cloud.readFile.mockImplementation(async (path) => {
      app.connection.raw.exec("DELETE FROM notes");
      void app.backup.forgetData();
      return files.get(path) ?? new Uint8Array();
    });

    expect(await restore(app, copy)).toEqual({ kind: "busy" });
    expect(app.notes()).toEqual([]);
    expect(app.state().isEnabled).toBe(false);
  });

  it("throws when the undo stays, and a second try deletes it", async () => {
    await setUp().backup.save();
    const app = setUp();
    await restore(app, await newest(app));
    const [undo] = app.named.values();
    const staysOpen = vi.spyOn(undo ?? app.connection, "closeAsync").mockResolvedValue();

    await expect(app.backup.forgetData()).rejects.toThrow("cannot delete");
    staysOpen.mockRestore();
    await app.backup.forgetData();
    expect(app.undoDatabases()).toEqual([]);
  });
});

describe("turning it off", () => {
  it("keeps the copies when the switch goes off", async () => {
    const app = setUp();
    await app.backup.save();
    app.backup.setEnabled(false);
    expect(await app.backup.save()).toEqual({ kind: "off" });
    expect(files.size).toBe(1);
  });

  it("deletes every install's copies, and writes no new one after", async () => {
    await setUp().backup.save();
    const app = setUp();
    app.backup.start();
    await app.backup.save();
    await app.backup.deleteAll();
    app.write("later");
    await app.move("background");
    expect(files.size).toBe(0);
  });

  it("says when the cloud is out of reach, and still turns off", async () => {
    const app = setUp();
    await app.backup.save();
    cloud.isCloudAvailable.mockResolvedValue(false);
    expect(await app.backup.deleteAll()).toEqual({ kind: "unavailable" });
    expect(app.state().isEnabled).toBe(false);
    expect(files.size).toBe(1);

    cloud.isCloudAvailable.mockResolvedValue(true);
    expect(await app.backup.deleteAll()).toEqual({ kind: "deleted" });
    expect(files.size).toBe(0);
  });

  it("tells a cloud that did not list the copies from a copy that stays", async () => {
    const app = setUp();
    await app.backup.save();
    cloud.readdir.mockRejectedValueOnce(new Error("offline"));
    await expect(app.backup.deleteAll()).rejects.toBeInstanceOf(CopiesNotListedError);

    cloud.isCloudAvailable.mockRejectedValueOnce(new Error("offline"));
    await expect(app.backup.deleteAll()).rejects.toBeInstanceOf(CopiesNotListedError);

    cloud.unlink.mockRejectedValueOnce(new Error("offline"));
    await expect(app.backup.deleteAll()).rejects.not.toBeInstanceOf(CopiesNotListedError);
  });

  it("deletes a copy that turned up after the list was read", async () => {
    const app = setUp();
    expect(await app.backup.find()).toEqual({ kind: "found", backups: [] });
    await setUp().backup.save();

    expect(await app.backup.deleteAll()).toEqual({ kind: "deleted" });
    expect(files.size).toBe(0);
  });

  it("takes a deleted copy the cloud still lists as gone", async () => {
    await setUp().backup.save();
    const listed = await cloud.readdir();
    const app = setUp();
    await app.backup.deleteAll();
    cloud.readdir.mockResolvedValue(listed);
    cloud.unlink.mockRejectedValue(new Error("not found"));

    expect(await app.backup.find()).toEqual({ kind: "found", backups: [] });
    expect(await app.backup.deleteAll()).toEqual({ kind: "deleted" });
  });

  it("deletes the copies it can when one stays, and throws", async () => {
    await setUp().backup.save();
    vi.advanceTimersByTime(1000);
    const app = setUp();
    await app.backup.save();
    cloud.unlink.mockRejectedValueOnce(new Error("offline"));

    await expect(app.backup.deleteAll()).rejects.toThrow("offline");
    expect(files.size).toBe(1);
    const found = await app.backup.find();
    expect(found.kind === "found" && found.backups.map(({ path }) => path)).toEqual([
      ...files.keys(),
    ]);
  });
});

describe("deleteCopies", () => {
  it("offers a deleted copy no more while the cloud still lists it", async () => {
    await setUp().backup.save();
    vi.advanceTimersByTime(1000);
    const app = setUp();
    await app.backup.save();
    const gone = await newest(app);
    const listed = await cloud.readdir();
    cloud.readdir.mockResolvedValue(listed);

    await app.backup.deleteCopies([gone.path]);

    const found = await app.backup.find();
    expect(found.kind === "found" && found.backups.map(({ path }) => path)).toEqual([
      ...files.keys(),
    ]);
    expect(files.size).toBe(1);
    expect(app.state().isEnabled).toBe(true);
  });

  it("deletes at once, ahead of a save under way", async () => {
    await setUp().backup.save();
    const app = setUp();
    const gone = await newest(app);
    vi.advanceTimersByTime(1000);
    const upload = Promise.withResolvers<void>();
    cloud.writeFile.mockReturnValueOnce(upload.promise);
    const saving = app.backup.save();
    await vi.waitFor(() => expect(cloud.writeFile).toHaveBeenCalledTimes(2));

    const deleting = app.backup.deleteCopies([gone.path]);
    await vi.advanceTimersByTimeAsync(0);
    expect(files.has(gone.path)).toBe(false);

    upload.resolve();
    await Promise.all([saving, deleting]);
  });

  it("deletes the others when one stays, and asks for that one alone on another try", async () => {
    await setUp().backup.save();
    vi.advanceTimersByTime(1000);
    const app = setUp();
    await app.backup.save();
    const paths = [...files.keys()];
    cloud.unlink.mockRejectedValueOnce(new Error("offline"));

    await expect(app.backup.deleteCopies(paths)).rejects.toThrow("offline");
    expect([...files.keys()]).toEqual(paths.slice(0, 1));

    await app.backup.deleteCopies(paths);
    expect(files.size).toBe(0);
    expect(cloud.unlink.mock.calls.map(([path]) => path)).toEqual([...paths, paths[0]]);
  });
});

it("finds nothing out when the cloud is out of reach", async () => {
  cloud.isCloudAvailable.mockResolvedValue(false);
  expect(await setUp().backup.find()).toEqual({ kind: "unavailable" });
});

const reporterDown = () => {
  throw new Error("reporter down");
};

describe("a throw from onError", () => {
  it("leaves a saved copy saved, and comes again on a later task", async () => {
    const app = setUp();
    app.onError.mockImplementation(reporterDown);
    cloud.unlink.mockRejectedValue(new Error("offline"));
    for (let count = 0; count < 2; count += 1) {
      vi.advanceTimersByTime(1000);
      await app.backup.save();
    }
    vi.advanceTimersByTime(1000);

    expect((await app.backup.save()).kind).toBe("saved");
    expect(() => vi.runOnlyPendingTimers()).toThrow("reporter down");
  });

  it("leaves a restore restored when onRestored threw too", async () => {
    const app = setUp();
    await app.backup.save();
    app.onRestored.mockImplementation(() => {
      throw new Error("app");
    });
    app.onError.mockImplementation(reporterDown);

    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
    expect(app.state()).toMatchObject({ isPending: true, restoreId: null });
    expect(() => vi.runOnlyPendingTimers()).toThrow("reporter down");
  });

  it("leaves a copy the app cannot use refused", async () => {
    const { app, copy } = await withOwnRows({
      prepare: () => Promise.reject(new Error("a row nobody can read")),
    });
    app.onError.mockImplementation(reporterDown);

    expect(await restore(app, copy)).toEqual({ kind: "unreadable" });
    expectUntouched(app);
    expect(() => vi.runOnlyPendingTimers()).toThrow("reporter down");
  });

  it("rejects nothing when a save in the background failed", async () => {
    const app = setUp();
    app.backup.start();
    app.onError.mockImplementation(reporterDown);
    cloud.writeFile.mockRejectedValueOnce(new Error("full"));
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      await expect(app.move("background")).rejects.toThrow("reporter down");
      await new Promise((resolve) => setImmediate(resolve));
    } finally {
      process.off("unhandledRejection", unhandled);
    }
    expect(unhandled).not.toHaveBeenCalled();
  });
});

const appDown = (): never => {
  throw new Error("app down");
};

describe("a throw from the app's own callbacks", () => {
  it("lets onRestored find the restore settled and the backup on", async () => {
    await setUp().backup.save();
    const app = setUp({ state: { isEnabled: null } });
    let seen: BackupState | null = null;
    app.onRestored.mockImplementation(() => {
      seen = app.state();
    });

    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
    expect(seen).toMatchObject({ isEnabled: true, isPending: true });
  });

  it("reports a throw from isBusy as the app leaves, and throws nothing into its listener", async () => {
    const app = setUp();
    app.backup.start();
    await vi.advanceTimersByTimeAsync(1000);
    app.isBusy.mockImplementation(appDown);

    await app.move("background");
    expect(app.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "save" });
  });

  it("stops a restore on a throw from isBusy, and keeps the rows", async () => {
    const { app, copy } = await withOwnRows();
    app.isBusy.mockImplementation(appDown);

    await expect(restore(app, copy)).rejects.toThrow("app down");
    expectUntouched(app);
  });

  it("rejects a save on a throw from isEmpty, and keeps the copy due", async () => {
    const app = setUp({ isEmpty: appDown });

    await expect(app.backup.save()).rejects.toThrow("app down");
    expect(app.state().isPending).toBe(true);
  });

  it("reports a throw from newestAt at a launch, and saves what was due", async () => {
    const app = setUp();
    await app.backup.save();
    const relaunched = setUp({ phone: app, newestAt: appDown });
    relaunched.write("since");
    relaunched.backup.start();
    await relaunched.move("background");

    expect(relaunched.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "save" });
    expect(relaunched.state().isPending).toBe(false);
  });

  it("reports an undo file that did not close, and the restore stands", async () => {
    const app = setUp();
    await app.backup.save();
    const undo = new TestConnection();
    undo.closeAsync = () => Promise.reject(new Error("busy file"));
    app.named.set("backup-before-restore.db", undo);

    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
    expect(app.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "finish" });
  });

  it("reports an undo file a launch could not delete", async () => {
    const app = setUp();
    await app.backup.save();
    expect(await restore(app, await newest(app))).toEqual({ kind: "restored" });
    const relaunched = setUp({ phone: app });
    const undo = relaunched.named.get("backup-before-restore.db");
    if (undo === undefined) {
      throw new Error("no undo file");
    }
    // It stays open, and expo-sqlite refuses to delete an open file.
    undo.closeAsync = async () => {};
    relaunched.backup.start();
    await vi.advanceTimersByTimeAsync(1000);

    expect(relaunched.onError).toHaveBeenCalledWith(expect.any(Error), { operation: "forgetUndo" });
    expect(relaunched.state().canUndoRestore).toBe(true);
  });
});
