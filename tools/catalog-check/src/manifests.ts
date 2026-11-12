import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

const versionsSchema = z.optional(z.record(z.string(), z.string()));

const manifestSchema = z.object({
  name: z.string(),
  private: z.optional(z.boolean()),
  dependencies: versionsSchema,
  devDependencies: versionsSchema,
  peerDependencies: versionsSchema,
});

/** What a `package.json` says about its dependencies. */
export type Manifest = {
  name: string;
  private: boolean;
  /** The version it installs each of its dependencies at, dev ones included. */
  versions: Record<string, string>;
  /** The range each of its peers takes. */
  peers: Record<string, string>;
};

/** The manifest of the `package.json` in `dir`. */
export function readManifest(dir: string): Manifest {
  const path = join(dir, "package.json");
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  return {
    name: manifest.name,
    private: manifest.private === true,
    versions: { ...manifest.dependencies, ...manifest.devDependencies },
    peers: manifest.peerDependencies ?? {},
  };
}

/** The manifest of each unit under `packages/` or `tools/` of the repository at `root`. */
export function manifestsIn(root: string, group: "packages" | "tools"): Manifest[] {
  const groupDir = join(root, group);
  if (!existsSync(groupDir)) {
    return [];
  }
  return readdirSync(groupDir)
    .map((name) => join(groupDir, name))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => readManifest(dir));
}
