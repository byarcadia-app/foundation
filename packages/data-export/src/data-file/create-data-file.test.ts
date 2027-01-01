import { afterEach, describe, expect, expectTypeOf, it, vi } from "vite-plus/test";
import { z } from "zod";

import { createDataFile } from "#src/index.ts";
import { appFileSystem } from "#test/app-file-system.ts";
import { onShareSheet, resetShareSheet } from "#test/react-native.ts";

const NOW = new Date("2026-11-09T10:00:00.000Z");

const journal = z.object({ notes: z.array(z.object({ id: z.number().int() })) });

// The file before: a string version, and its data one level down.
const journalV1 = z.object({ version: z.literal("1.0"), data: journal });

afterEach(() => {
  resetShareSheet();
});

function expectCacheEmpty(app: ReturnType<typeof appFileSystem>) {
  expect(app.disk.size).toBe(0);
  expect(app.directories.size).toBe(0);
}

function setup() {
  const app = appFileSystem();
  return { app, ...createDataFile({ fileSystem: app.fileSystem, version: 2, schema: journal }) };
}

describe("exportDataFile", () => {
  it("writes the envelope to a file in the cache and shares that file", async () => {
    const { app, exportDataFile } = setup();
    let written: string | undefined;
    let sharedUrl: string | undefined;
    onShareSheet((options) => {
      sharedUrl = options.url;
      written = app.disk.get(options.url ?? "");
      return Promise.resolve({ action: "sharedAction" });
    });

    await exportDataFile({
      fileName: "journal-2026-11-09.json",
      payload: { notes: [{ id: 1 }] },
      now: NOW,
    });

    expect(sharedUrl).toMatch(/^file:\/\/\/cache\/[^/]+\/journal-2026-11-09\.json$/);
    expect(JSON.parse(written ?? "")).toEqual({
      notes: [{ id: 1 }],
      version: 2,
      exportedAt: "2026-11-09T10:00:00.000Z",
    });
  });

  it("keeps the app's own version and exportedAt out of the file", async () => {
    const app = appFileSystem();
    const schema = z.looseObject({});
    const { exportDataFile } = createDataFile({ fileSystem: app.fileSystem, version: 2, schema });
    let written = "";
    onShareSheet((options) => {
      written = app.disk.get(options.url ?? "") ?? "";
      return Promise.resolve({ action: "sharedAction" });
    });

    await exportDataFile({
      fileName: "a.json",
      payload: { version: 9, exportedAt: "never" },
      now: NOW,
    });

    expect(JSON.parse(written)).toMatchObject({ version: 2, exportedAt: NOW.toISOString() });
  });

  it("leads the file with the envelope, ahead of the payload", async () => {
    const { app, exportDataFile } = setup();
    let written = "";
    onShareSheet((options) => {
      written = app.disk.get(options.url ?? "") ?? "";
      return Promise.resolve({ action: "sharedAction" });
    });

    await exportDataFile({ fileName: "a.json", payload: { notes: [] }, now: NOW });

    expect(Object.keys(JSON.parse(written))).toEqual(["version", "exportedAt", "notes"]);
  });

  it("resolves shared once the person shared, and deletes the file", async () => {
    const { app, exportDataFile } = setup();

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).resolves.toEqual({
      shared: true,
    });
    expectCacheEmpty(app);
  });

  it("resolves not shared when the person dismisses the sheet, and deletes the file", async () => {
    const { app, exportDataFile } = setup();
    onShareSheet(() => Promise.resolve({ action: "dismissedAction" }));

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).resolves.toEqual({
      shared: false,
    });
    expectCacheEmpty(app);
  });

  it("deletes the file after a failed share, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    onShareSheet(() => Promise.reject(new Error("share sheet failed")));

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).rejects.toThrow(
      "share sheet failed",
    );
    expectCacheEmpty(app);
  });

  it("deletes the file after a failed write, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    const failure = new Error("disk full");
    app.failWrite(failure);

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).rejects.toBe(
      failure,
    );
    expectCacheEmpty(app);
  });

  it("leaves nothing behind when the file cannot be created, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    app.failCreate(new Error("no cache"));

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).rejects.toThrow(
      "no cache",
    );
    expectCacheEmpty(app);
  });

  it("leaves nothing behind when the directory cannot be created, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    app.failCreateDirectory(new Error("no cache"));

    await expect(exportDataFile({ fileName: "a.json", payload: { notes: [] } })).rejects.toThrow(
      "no cache",
    );
    expectCacheEmpty(app);
  });

  it("shares the file under the name the app gave it", async () => {
    const { exportDataFile } = setup();
    let sharedUrl = "";
    onShareSheet((options) => {
      sharedUrl = options.url ?? "";
      return Promise.resolve({ action: "sharedAction" });
    });

    await exportDataFile({ fileName: "my journal.json", payload: { notes: [] } });

    expect(sharedUrl.split("/").at(-1)).toBe("my journal.json");
  });

  it("keeps the first export's file while a second export of the same name fails to share", async () => {
    const { app, exportDataFile } = setup();
    let firstUrl = "";
    let closeFirstSheet: ((result: { action: "sharedAction" }) => void) | undefined;
    let sharesOpened = 0;
    onShareSheet((options) => {
      sharesOpened += 1;
      if (sharesOpened > 1) {
        return Promise.reject(new Error("share sheet failed"));
      }
      firstUrl = options.url ?? "";
      return new Promise((resolve) => {
        closeFirstSheet = resolve;
      });
    });

    const first = exportDataFile({ fileName: "journal.json", payload: { notes: [{ id: 1 }] } });
    await vi.waitFor(() => {
      expect(firstUrl).not.toBe("");
    });
    await expect(
      exportDataFile({ fileName: "journal.json", payload: { notes: [{ id: 2 }] } }),
    ).rejects.toThrow("share sheet failed");

    expect(JSON.parse(app.disk.get(firstUrl) ?? "null")).toMatchObject({ notes: [{ id: 1 }] });

    closeFirstSheet?.({ action: "sharedAction" });
    await first;
    expectCacheEmpty(app);
  });
});

describe("exportDataFile payload type", () => {
  it("fails to compile for a Map, and for the shape of an older version", () => {
    const { exportDataFile } = setup();

    expectTypeOf(exportDataFile).toBeCallableWith({
      fileName: "a.json",
      // @ts-expect-error a Map is not in the schema's input
      payload: { notes: new Map() },
    });
    expectTypeOf(exportDataFile).toBeCallableWith({
      fileName: "a.json",
      // @ts-expect-error the older file's shape is not the current payload
      payload: { version: "1.0", data: { notes: [] } },
    });
  });
});

describe("importDataFile", () => {
  it("asks the picker for a JSON file", async () => {
    const { app, importDataFile } = setup();
    app.pickCancels();

    await importDataFile();

    expect(app.File.pickFileAsync).toHaveBeenCalledWith({ mimeTypes: ["application/json"] });
  });

  it("reads back, from the file an export wrote, the payload as exported", async () => {
    const { app, exportDataFile, importDataFile } = setup();
    onShareSheet((options) => {
      app.pickReturns(app.disk.get(options.url ?? "") ?? "");
      return Promise.resolve({ action: "sharedAction" });
    });
    const payload = { notes: [{ id: 1 }, { id: 2 }] };

    await exportDataFile({ fileName: "a.json", payload, now: NOW });

    await expect(importDataFile()).resolves.toEqual({ kind: "readable", data: payload });
  });

  it("reads a file of a later version as newer", async () => {
    const { app, importDataFile } = setup();
    app.pickReturns(JSON.stringify({ version: 3, anything: "new" }));

    await expect(importDataFile()).resolves.toEqual({ kind: "newer" });
  });

  it("reads a file the older schema matches as older, whole", async () => {
    const app = appFileSystem();
    const { importDataFile } = createDataFile({
      fileSystem: app.fileSystem,
      version: 2,
      schema: journal,
      older: journalV1,
    });
    const written = { version: "1.0", data: { notes: [{ id: 1 }] } };
    app.pickReturns(JSON.stringify(written));

    await expect(importDataFile()).resolves.toEqual({ kind: "older", data: written });
  });

  it("reads malformed JSON and a mismatched shape as unreadable", async () => {
    const { app, importDataFile } = setup();

    app.pickReturns("not json");
    await expect(importDataFile()).resolves.toEqual({ kind: "unreadable" });

    app.pickReturns(JSON.stringify({ version: 2, notes: [{ id: "x" }] }));
    await expect(importDataFile()).resolves.toEqual({ kind: "unreadable" });
  });

  it("reads a cancelled pick as canceled", async () => {
    const { app, importDataFile } = setup();
    app.pickCancels();

    await expect(importDataFile()).resolves.toEqual({ kind: "canceled" });
  });

  it("strips the envelope before the schema, so a strict schema parses", async () => {
    const app = appFileSystem();
    const schema = z.strictObject({ notes: z.array(z.string()) });
    const { importDataFile } = createDataFile({ fileSystem: app.fileSystem, version: 2, schema });
    app.pickReturns(JSON.stringify({ version: 2, exportedAt: "x", notes: ["a"] }));

    await expect(importDataFile()).resolves.toEqual({ kind: "readable", data: { notes: ["a"] } });
  });

  it("returns the schema's output, so a transform reaches the app", async () => {
    const app = appFileSystem();
    const schema = z.object({ notes: z.array(z.string()).transform((notes) => notes.length) });
    const { importDataFile } = createDataFile({ fileSystem: app.fileSystem, version: 2, schema });
    app.pickReturns(JSON.stringify({ version: 2, notes: ["a", "b"] }));

    await expect(importDataFile()).resolves.toEqual({ kind: "readable", data: { notes: 2 } });
  });

  it("reads a file of an earlier whole-number version with older, and as unreadable without it", async () => {
    const app = appFileSystem();
    const older = z.object({ version: z.literal(1), items: z.array(z.string()) });
    const written = { version: 1, items: ["a"] };
    const withOlder = createDataFile({
      fileSystem: app.fileSystem,
      version: 2,
      schema: journal,
      older,
    });
    app.pickReturns(JSON.stringify(written));

    await expect(withOlder.importDataFile()).resolves.toEqual({ kind: "older", data: written });

    const without = setup();
    without.app.pickReturns(JSON.stringify(written));
    await expect(without.importDataFile()).resolves.toEqual({ kind: "unreadable" });
  });

  it("does not offer a damaged current file to older", async () => {
    const app = appFileSystem();
    const older = z.looseObject({ version: z.literal(2) });
    const { importDataFile } = createDataFile({
      fileSystem: app.fileSystem,
      version: 2,
      schema: journal,
      older,
    });
    app.pickReturns(JSON.stringify({ version: 2, notes: [{ id: "x" }] }));

    await expect(importDataFile()).resolves.toEqual({ kind: "unreadable" });
  });

  it.each([null, 7, "text", [], { notes: [] }, { version: "3" }, { version: 3.5 }])(
    "reads %j as unreadable: only a whole version past the current one is newer",
    async (value) => {
      const { app, importDataFile } = setup();
      app.pickReturns(JSON.stringify(value));

      await expect(importDataFile()).resolves.toEqual({ kind: "unreadable" });
    },
  );
});
