import { listUnits, readManifest } from "@byarcadia-app/tool-shared/units";
import type { UnitGroup } from "@byarcadia-app/tool-shared/units";
import * as z from "zod/mini";

const versionsSchema = z.optional(z.record(z.string(), z.string()));

const manifestSchema = z.object({
  name: z.string(),
  private: z.optional(z.boolean()),
  files: z.optional(z.array(z.string())),
  dependencies: versionsSchema,
  devDependencies: versionsSchema,
  peerDependencies: versionsSchema,
});

/** What a `package.json` says about its dependencies. */
export type Manifest = {
  name: string;
  private: boolean;
  /** The paths its `files` lists. */
  files: string[];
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
    files: manifest.files ?? [],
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

const installedSchema = z.object({ version: z.string(), dependencies: versionsSchema });

/** The `vite-plus` that `pnpm install` put in the repository at `root`. */
export type InstalledVitePlus = {
  version: string;
  /** The version it depends on each of its dependencies at, as its manifest writes it. */
  dependencies: Record<string, string>;
};

/** The `vite-plus` in the root `node_modules` of the repository at `root`. */
export function installedVitePlus(root: string): InstalledVitePlus {
  const { version, dependencies } = readManifest(installedSchema, root, "node_modules/vite-plus");
  return { version, dependencies: dependencies ?? {} };
}
