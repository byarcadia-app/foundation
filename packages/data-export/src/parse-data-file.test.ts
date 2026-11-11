import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { parseDataFile } from "./parse-data-file.ts";

const notes = z.object({ notes: z.array(z.object({ id: z.number().int(), text: z.string() })) });

// A file of the shape before: its version is a string, not a number, and its data sits one level down.
const backupV1 = z.object({ version: z.literal("1.0"), data: notes });

const options = { version: 2, schema: notes, older: backupV1 };

describe("parseDataFile", () => {
  it("parses the payload of a current file and strips the envelope", () => {
    const text = JSON.stringify({
      version: 2,
      exportedAt: "2026-11-09T10:00:00.000Z",
      notes: [{ id: 1, text: "a" }],
    });

    expect(parseDataFile(text, options)).toEqual({
      kind: "readable",
      data: { notes: [{ id: 1, text: "a" }] },
    });
  });

  it("strips the envelope even from a strict schema", () => {
    const schema = z.strictObject({ notes: z.array(z.string()) });
    const text = JSON.stringify({ version: 2, exportedAt: "x", notes: ["a"] });

    expect(parseDataFile(text, { version: 2, schema })).toEqual({
      kind: "readable",
      data: { notes: ["a"] },
    });
  });

  it("returns the schema's output, so a transform reaches the app", () => {
    const schema = z.object({ notes: z.array(z.string()).transform((value) => value.length) });
    const text = JSON.stringify({ version: 2, notes: ["a", "b"] });

    expect(parseDataFile(text, { version: 2, schema })).toEqual({
      kind: "readable",
      data: { notes: 2 },
    });
  });

  it("tells a file of a later version from a damaged one, even when its shape is unknown", () => {
    expect(parseDataFile(JSON.stringify({ version: 3, anything: ["new"] }), options)).toEqual({
      kind: "newer",
    });
  });

  it("reads a file of an earlier version whole with older", () => {
    const written = { version: "1.0", data: { notes: [{ id: 1, text: "a" }] } };

    expect(parseDataFile(JSON.stringify(written), options)).toEqual({
      kind: "older",
      data: written,
    });
  });

  it("reads a file of an earlier whole-number version with older", () => {
    const older = z.object({ version: z.literal(1), items: z.array(z.string()) });
    const text = JSON.stringify({ version: 1, items: ["a"] });

    expect(parseDataFile(text, { version: 2, schema: notes, older })).toEqual({
      kind: "older",
      data: { version: 1, items: ["a"] },
    });
  });

  it("calls an earlier file unreadable when no older schema is given", () => {
    expect(
      parseDataFile(JSON.stringify({ version: 1, notes: [] }), { version: 2, schema: notes }),
    ).toEqual({
      kind: "unreadable",
    });
  });

  it("calls a file unreadable when it is not JSON", () => {
    expect(parseDataFile("not json", options)).toEqual({ kind: "unreadable" });
    expect(parseDataFile("", options)).toEqual({ kind: "unreadable" });
  });

  it("calls a current file unreadable when the schema refuses it, and keeps no part of it", () => {
    const damaged = { version: 2, exportedAt: "x", notes: [{ id: "x" }] };

    expect(parseDataFile(JSON.stringify(damaged), options)).toEqual({ kind: "unreadable" });
  });

  it("does not offer a damaged current file to older", () => {
    const older = z.looseObject({ version: z.literal(2) });
    const text = JSON.stringify({ version: 2, notes: [{ id: "x" }] });

    expect(parseDataFile(text, { version: 2, schema: notes, older })).toEqual({
      kind: "unreadable",
    });
  });

  it.each([null, 7, "text", [], { notes: [] }, { version: "3" }, { version: 3.5 }])(
    "calls %j unreadable: only a whole version past the app's reads as newer",
    (value) => {
      expect(parseDataFile(JSON.stringify(value), options)).toEqual({ kind: "unreadable" });
    },
  );
});
