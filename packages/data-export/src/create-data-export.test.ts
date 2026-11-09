import { afterEach, describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { createDataExport, readDataFile } from "#src/index.ts";
import { appFileSystem } from "#test/app-file-system.ts";
import { onShareSheet, resetShareSheet } from "#test/react-native.ts";

const NOW = new Date("2026-11-09T10:00:00.000Z");

afterEach(() => {
  resetShareSheet();
});

function setup() {
  const app = appFileSystem();
  return { app, ...createDataExport({ fileSystem: app.fileSystem }) };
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
      version: 2,
      payload: { notes: [{ id: 1 }] },
      now: NOW,
    });

    expect(sharedUrl).toBe("file:///cache/journal-2026-11-09.json");
    expect(JSON.parse(written ?? "")).toEqual({
      notes: [{ id: 1 }],
      version: 2,
      exportedAt: "2026-11-09T10:00:00.000Z",
    });
  });

  it("keeps the app's own version and exportedAt out of the file", async () => {
    const { app, exportDataFile } = setup();
    let written = "";
    onShareSheet((options) => {
      written = app.disk.get(options.url ?? "") ?? "";
      return Promise.resolve({ action: "sharedAction" });
    });

    await exportDataFile({
      fileName: "a.json",
      version: 2,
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

    await exportDataFile({
      fileName: "a.json",
      version: 2,
      payload: { notes: [], version: 9 },
      now: NOW,
    });

    expect(Object.keys(JSON.parse(written))).toEqual(["version", "exportedAt", "notes"]);
  });

  it("resolves shared once the person shared, and deletes the file", async () => {
    const { app, exportDataFile } = setup();

    await expect(exportDataFile({ fileName: "a.json", version: 1, payload: {} })).resolves.toEqual({
      shared: true,
    });
    expect(app.disk.size).toBe(0);
  });

  it("resolves not shared when the person dismisses the sheet, and deletes the file", async () => {
    const { app, exportDataFile } = setup();
    onShareSheet(() => Promise.resolve({ action: "dismissedAction" }));

    await expect(exportDataFile({ fileName: "a.json", version: 1, payload: {} })).resolves.toEqual({
      shared: false,
    });
    expect(app.disk.size).toBe(0);
  });

  it("deletes the file after a failed share, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    onShareSheet(() => Promise.reject(new Error("share sheet failed")));

    await expect(exportDataFile({ fileName: "a.json", version: 1, payload: {} })).rejects.toThrow(
      "share sheet failed",
    );
    expect(app.disk.size).toBe(0);
  });

  it("deletes the file after a failed write, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    const failure = new Error("disk full");
    app.failWrite(failure);

    await expect(exportDataFile({ fileName: "a.json", version: 1, payload: {} })).rejects.toBe(
      failure,
    );
    expect(app.disk.size).toBe(0);
  });

  it("leaves nothing behind when the file cannot be created, and rethrows", async () => {
    const { app, exportDataFile } = setup();
    app.failCreate(new Error("no cache"));

    await expect(exportDataFile({ fileName: "a.json", version: 1, payload: {} })).rejects.toThrow(
      "no cache",
    );
    expect(app.disk.size).toBe(0);
  });

  it("writes a file readDataFile reads back", async () => {
    const { app, exportDataFile } = setup();
    let written = "";
    onShareSheet((options) => {
      written = app.disk.get(options.url ?? "") ?? "";
      return Promise.resolve({ action: "sharedAction" });
    });
    const schema = z.object({
      version: z.literal(2),
      exportedAt: z.iso.datetime(),
      notes: z.array(z.string()),
    });

    await exportDataFile({ fileName: "a.json", version: 2, payload: { notes: ["a"] }, now: NOW });

    expect(readDataFile(written, { version: 2, schema })).toEqual({
      kind: "readable",
      data: { version: 2, exportedAt: NOW.toISOString(), notes: ["a"] },
    });
  });
});

describe("pickDataFile", () => {
  it("asks the picker for a JSON file", async () => {
    const { app, pickDataFile } = setup();
    app.pickCancels();

    await pickDataFile();

    expect(app.File.pickFileAsync).toHaveBeenCalledWith({ mimeTypes: ["application/json"] });
  });

  it("returns the text of the picked file", async () => {
    const { app, pickDataFile } = setup();
    app.pickReturns('{"version":2}');

    await expect(pickDataFile()).resolves.toEqual({ kind: "picked", text: '{"version":2}' });
  });

  it("returns canceled when the person backs out", async () => {
    const { app, pickDataFile } = setup();
    app.pickCancels();

    await expect(pickDataFile()).resolves.toEqual({ kind: "canceled" });
  });
});
