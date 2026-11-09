import * as z from "zod/mini";
import * as core from "zod/v4/core";

/** What reading a file's text gives: its payload, or why there is none. */
export type DataFileRead<Data> =
  | { kind: "readable"; data: Data }
  | { kind: "newer" }
  | { kind: "unreadable" };

export type ReadDataFileOptions<Schema extends core.$ZodType> = {
  /** The newest version the app reads, a whole number. A file of a later one reads as `newer`. */
  version: number;
  /** The app's schema for the whole file, envelope fields included; one union covers old versions. */
  schema: Schema;
};

/**
 * Reads the text of a file the app exported earlier. A file of a later version is told apart before
 * the schema sees it, so an older app says "update" and never "damaged". A file parses whole or not
 * at all.
 */
export function readDataFile<Schema extends core.$ZodType>(
  text: string,
  { version, schema }: ReadDataFileOptions<Schema>,
): DataFileRead<core.output<Schema>> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { kind: "unreadable" };
  }

  const newer = z.object({ version: z.int().check(z.gt(version)) });
  if (z.safeParse(newer, value).success) {
    return { kind: "newer" };
  }

  const parsed = core.safeParse(schema, value);
  return parsed.success ? { kind: "readable", data: parsed.data } : { kind: "unreadable" };
}
