import { listUnits, readManifest } from "@byarcadia-app/tool-shared/units";
import type { UnitGroup } from "@byarcadia-app/tool-shared/units";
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
  /** The names it lists under `dependencies`, which an app installs with it. */
  runtime: string[];
  /** The range each of its peers takes. */
  peers: Record<string, string>;
};

function toManifest(manifest: z.output<typeof manifestSchema>): Manifest {
  return {
    name: manifest.name,
    private: manifest.private === true,
    versions: { ...manifest.dependencies, ...manifest.devDependencies },
    runtime: Object.keys(manifest.dependencies ?? {}),
    peers: manifest.peerDependencies ?? {},
  };
}

/** The manifest of `dir`, from the repository at `root`: the root's own without `dir`. */
export function manifestOf(root: string, dir?: string): Manifest {
  return toManifest(readManifest(manifestSchema, root, dir));
}

/** The manifest of each unit in `groups` of the repository at `root`, Packages and Tools by default. */
export function unitManifests(root: string, groups?: UnitGroup[]): Manifest[] {
  return listUnits(manifestSchema, root, groups).map(({ manifest }) => toManifest(manifest));
}
