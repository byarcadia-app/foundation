import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { readDataFile } from "#src/index.ts";

const backupV2 = z.object({
  version: z.literal(2),
  exportedAt: z.iso.datetime(),
  notes: z.array(z.object({ id: z.number().int(), text: z.string() })),
});

// A file of the shape before: its version is a string, not a number.
const backupV1 = z.object({
  version: z.literal("1.0"),
  data: z.object({ notes: z.array(z.object({ id: z.number().int(), text: z.string() })) }),
});

const options = { version: 2, schema: backupV2 };

describe("readDataFile", () => {
  it("returns the payload the app's schema parses", () => {
    const written = {
      version: 2,
      exportedAt: "2026-11-09T10:00:00.000Z",
      notes: [{ id: 1, text: "a" }],
    };

    expect(readDataFile(JSON.stringify(written), options)).toEqual({
      kind: "readable",
      data: written,
    });
  });

  it("returns the schema's output, so a transform reaches the app", () => {
    const schema = z.object({
      version: z.literal(2),
      notes: z.array(z.string()).transform((notes) => notes.length),
    });

    expect(
      readDataFile(JSON.stringify({ version: 2, notes: ["a", "b"] }), { version: 2, schema }),
    ).toEqual({
      kind: "readable",
      data: { version: 2, notes: 2 },
    });
  });

  it("tells a file of a later version from a damaged one, even when its shape is unknown", () => {
    expect(readDataFile(JSON.stringify({ version: 3, anything: ["new"] }), options)).toEqual({
      kind: "newer",
    });
  });

  it("reads a file of the current version as readable, never as newer", () => {
    const text = JSON.stringify({ version: 2, exportedAt: "2026-11-09T10:00:00.000Z", notes: [] });

    expect(readDataFile(text, options).kind).toBe("readable");
  });

  it("reads an older version through a union the app builds", () => {
    const written = { version: "1.0", data: { notes: [{ id: 1, text: "a" }] } };
    const schema = z.union([backupV2, backupV1]);

    expect(readDataFile(JSON.stringify(written), { version: 2, schema })).toEqual({
      kind: "readable",
      data: written,
    });
  });

  it("calls a file unreadable when it is not JSON", () => {
    expect(readDataFile("not json", options)).toEqual({ kind: "unreadable" });
    expect(readDataFile("", options)).toEqual({ kind: "unreadable" });
  });

  it("calls a file unreadable when the schema refuses it, and keeps no part of it", () => {
    const damaged = { version: 2, exportedAt: "2026-11-09T10:00:00.000Z", notes: [{ id: "x" }] };

    expect(readDataFile(JSON.stringify(damaged), options)).toEqual({ kind: "unreadable" });
  });

  it.each([null, 7, "text", [], { notes: [] }, { version: "3" }, { version: 3.5 }])(
    "calls %j unreadable: only a whole version past the app's reads as newer",
    (value) => {
      expect(readDataFile(JSON.stringify(value), options)).toEqual({ kind: "unreadable" });
    },
  );
});
