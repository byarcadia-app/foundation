import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

/** A directory of the workspace whose subdirectories with a `package.json` are its units. */
export type UnitGroup = "packages" | "tools";

/** A Package or a Tool, with its `package.json` as the caller's schema reads it. */
export type Unit<Manifest> = {
  /** From the repository's root, as `packages/ui`. */
  dir: string;
  manifest: Manifest;
};

const allGroups: UnitGroup[] = ["packages", "tools"];

/**
 * The JSON `text` read from `file`, as `schema` reads it, or an error that names the file and the
 * bad fields. It reads a `package.json`, and any other JSON file a Tool holds.
 */
export function parseManifest<Schema extends z.ZodMiniType>(
  schema: Schema,
  file: string,
  text: string,
): z.output<Schema> {
  const parsed = schema.safeParse(JSON.parse(text));
  if (!parsed.success) {
    throw new Error(`${file} is malformed:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/** The `package.json` of `dir`, from the repository at `root`, as `schema` reads it. */
export function readManifest<Schema extends z.ZodMiniType>(
  schema: Schema,
  root: string,
  dir = ".",
): z.output<Schema> {
  const file = join(root, dir, "package.json");
  return parseManifest(schema, file, readFileSync(file, "utf8"));
}

/**
 * Each unit of the repository at `root` in `groups`, by group and then by name: a directory with a
 * `package.json`. A group the repository lacks holds none.
 */
export function listUnits<Schema extends z.ZodMiniType>(
  schema: Schema,
  root: string,
  groups: UnitGroup[] = allGroups,
): Unit<z.output<Schema>>[] {
  return groups.flatMap((group) => {
    const parent = join(root, group);
    if (!existsSync(parent)) {
      return [];
    }
    return readdirSync(parent, { withFileTypes: true })
      .filter(
        (entry) => entry.isDirectory() && existsSync(join(parent, entry.name, "package.json")),
      )
      .map((entry) => join(group, entry.name))
      .toSorted()
      .map((dir) => ({ dir, manifest: readManifest(schema, root, dir) }));
  });
}
