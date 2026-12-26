import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { parseManifest } from "@byarcadia-app/tool-shared/units";
import * as z from "zod/mini";

import { git, inTemporaryDirectory, outputOf } from "./process.ts";

const versionsSchema = z.optional(z.record(z.string(), z.string()));
type Versions = Record<string, string> | undefined;

/** A `package.json`: a parse keeps every field, to be written back, and these are read. */
export type Manifest = {
  name: string;
  version?: string | undefined;
  private?: boolean | undefined;
  packageManager?: string | undefined;
  dependencies?: Versions;
  devDependencies?: Versions;
  peerDependencies?: Versions;
};

export const manifestSchema: z.ZodMiniType<Manifest> = z.looseObject({
  name: z.string(),
  version: z.optional(z.string()),
  private: z.optional(z.boolean()),
  packageManager: z.optional(z.string()),
  dependencies: versionsSchema,
  devDependencies: versionsSchema,
  peerDependencies: versionsSchema,
});

export type Unit = {
  /** From the repository's root, as `packages/ui`. */
  dir: string;
  manifest: Manifest;
};

/** The versions each named catalog holds, by dependency. */
export type Catalogs = Record<string, Record<string, string>>;

const catalogsSchema: z.ZodMiniType<Catalogs> = z.record(
  z.string(),
  z.record(z.string(), z.string()),
);

/** The text of `file` at `ref`. */
export function show(root: string, ref: string, file: string): string {
  return outputOf("git", ["show", `${ref}:${file}`], root).toString("utf8");
}

export function holds(root: string, ref: string, file: string): boolean {
  return git(root, ["ls-tree", "--name-only", ref, "--", file]) !== "";
}

export function manifestAt(root: string, ref: string, dir: string): Manifest {
  const file = dir === "." ? "package.json" : `${dir}/package.json`;
  return parseManifest(manifestSchema, file, show(root, ref, file));
}

/** Each Package and Tool at `ref`, by its name. */
export function unitsAt(root: string, ref: string): Map<string, Unit> {
  const files = git(root, ["ls-tree", "-r", "--name-only", ref, "--", "packages", "tools"]);
  const units = files
    .split("\n")
    .flatMap((file) => /^((?:packages|tools)\/[^/]+)\/package\.json$/.exec(file)?.[1] ?? [])
    .map((dir) => ({ dir, manifest: manifestAt(root, ref, dir) }));
  return new Map(units.map((unit) => [unit.manifest.name, unit]));
}

/** The catalogs of `pnpm-workspace.yaml` at `ref`, as pnpm reads them. */
export function catalogsAt(root: string, ref: string): Catalogs {
  return inTemporaryDirectory((directory) => {
    writeFileSync(join(directory, "pnpm-workspace.yaml"), show(root, ref, "pnpm-workspace.yaml"));
    const printed = outputOf("pnpm", ["config", "get", "catalogs", "--json"], directory);
    return parseManifest(catalogsSchema, "pnpm-workspace.yaml", printed.toString("utf8"));
  });
}
