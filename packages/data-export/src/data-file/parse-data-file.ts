import * as z from "zod/mini";
import * as core from "zod/v4/core";

/** What importing a file gives: its payload, an older file whole, or why there is none. */
export type DataFileImport<Data, OlderData> =
  | { kind: "canceled" }
  | { kind: "readable"; data: Data }
  | { kind: "older"; data: OlderData }
  | { kind: "newer" }
  | { kind: "unreadable" };

export type ParseDataFileOptions<Schema extends core.$ZodType, Older extends core.$ZodType> = {
  version: number;
  schema: Schema;
  older?: Older | undefined;
};

type Parsed<Schema extends core.$ZodType, Older extends core.$ZodType> = Exclude<
  DataFileImport<core.output<Schema>, core.output<Older>>,
  { kind: "canceled" }
>;

// A current file leads with the envelope; only its `version` is read, whatever else the file holds.
const envelope = z.looseObject({ version: z.int() });

/**
 * Reads the text of a file by its `version`: a later one is `newer` before any schema sees it, the
 * current one parses its payload with `schema`, and any other file parses whole with `older`.
 */
export function parseDataFile<Schema extends core.$ZodType, Older extends core.$ZodType>(
  text: string,
  { version, schema, older }: ParseDataFileOptions<Schema, Older>,
): Parsed<Schema, Older> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { kind: "unreadable" };
  }

  const header = z.safeParse(envelope, value);
  if (header.success) {
    if (header.data.version > version) {
      return { kind: "newer" };
    }

    if (header.data.version === version) {
      const { version: _version, exportedAt: _exportedAt, ...payload } = header.data;
      const parsed = core.safeParse(schema, payload);
      return parsed.success ? { kind: "readable", data: parsed.data } : { kind: "unreadable" };
    }
  }

  if (older === undefined) {
    return { kind: "unreadable" };
  }

  const parsed = core.safeParse(older, value);
  return parsed.success ? { kind: "older", data: parsed.data } : { kind: "unreadable" };
}
