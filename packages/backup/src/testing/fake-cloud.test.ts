import { CloudStorage } from "react-native-cloud-storage";
import { beforeEach, expect, it } from "vite-plus/test";

import { createBackup, DEFAULT_BACKUP_STATE, type BackupState } from "#src/index.ts";
import { TestConnection } from "#test/test-connection.ts";

import { CloudStorage as sharedFake, createFakeCloud } from "./index.ts";

beforeEach(() => {
  sharedFake.reset();
});

function createApp(cloud: Parameters<typeof createBackup>[0]["cloud"]) {
  const connection = new TestConnection();
  connection.raw.exec(`
    CREATE TABLE __drizzle_migrations (created_at NUMERIC);
    INSERT INTO __drizzle_migrations VALUES (100);
    CREATE TABLE notes (body TEXT);
    INSERT INTO notes VALUES ('first');
  `);
  let state: BackupState = { ...DEFAULT_BACKUP_STATE, isEnabled: true };
  return createBackup({
    connection,
    sqlite: {
      openDatabaseAsync: async (name) => new TestConnection(name),
      deleteDatabaseAsync: async () => {},
      deserializeDatabaseAsync: async () => new TestConnection(),
      backupDatabaseSync: () => {},
    },
    cloud,
    migrations: { journal: { entries: [{ when: 100 }] } },
    storage: {
      read: () => state,
      write: (next) => {
        state = next;
      },
    },
    appState: { addEventListener: () => ({ remove: () => {} }) },
    onRestored: () => {},
    onError: (cause) => {
      throw cause;
    },
  });
}

it("stands in for the SDK's CloudStorage where the app's test config points the SDK at it", async () => {
  // Typed as the SDK's own `CloudStorage`, as the app's code imports it; the fake at run time.
  const backup = createApp(CloudStorage);

  const saved = await backup.save();
  expect(saved.kind).toBe("saved");
  expect([...sharedFake.files.keys()]).toEqual([saved.kind === "saved" && saved.backup.path]);
  expect(await backup.find()).toEqual({
    kind: "found",
    backups: [saved.kind === "saved" && saved.backup],
  });
});

it("keeps the files of each fake apart", async () => {
  const cloud = createFakeCloud();
  await createApp(cloud).save();

  expect(cloud.files.size).toBe(1);
  expect(sharedFake.files.size).toBe(0);
});

it("lists the files of one folder by name, and reads them back", async () => {
  const cloud = createFakeCloud();
  const bytes = new Uint8Array([1, 2, 3]);
  await cloud.writeFile("/a.db", bytes, { mimeType: "application/vnd.sqlite3" });
  cloud.files.set("/Documents/b.txt", new Uint8Array());

  expect(await cloud.readdir("/")).toEqual(["a.db"]);
  expect(await cloud.readdir("/Documents")).toEqual(["b.txt"]);
  expect(await cloud.readFile("/a.db", { format: "bytes" })).toEqual(bytes);
});

it("refuses to read or delete a file that is not there", async () => {
  const cloud = createFakeCloud();

  await expect(cloud.readFile("/gone.db", { format: "bytes" })).rejects.toThrow("/gone.db");
  await expect(cloud.unlink("/gone.db")).rejects.toThrow("/gone.db");
});

it("answers as a phone with iCloud off", async () => {
  const cloud = createFakeCloud();
  cloud.isAvailable = false;

  expect(await createApp(cloud).save()).toEqual({ kind: "unavailable" });
  expect(await createApp(cloud).find()).toEqual({ kind: "unavailable" });
});

it("starts over on reset, with the calls a test replaced put back", async () => {
  sharedFake.isAvailable = false;
  sharedFake.readdir = () => Promise.reject(new Error("offline"));
  await sharedFake.writeFile("/a.db", new Uint8Array(), { mimeType: "application/vnd.sqlite3" });

  sharedFake.reset();

  expect(await sharedFake.isCloudAvailable()).toBe(true);
  expect(await sharedFake.readdir("/")).toEqual([]);
});
