import { join } from "node:path";

import * as z from "zod/mini";

import { readRequired, type Tree } from "./tree.ts";

const Names = z.catch(z.record(z.string(), z.string()), {});

const Person = z.union([
  z.pipe(
    z.string(),
    z.transform((person) => person.replace(/<[^>]*>|\([^)]*\)/g, "").trim()),
  ),
  z.pipe(
    z.object({ name: z.string().check(z.trim()) }),
    z.transform((person) => person.name),
  ),
]);

/** What the list reads from a package.json, with each shape npm allows for a field made one. */
export type Manifest = {
  name: string;
  /** `name@version`. */
  key: string;
  version: string;
  licence: string | null;
  author: string | null;
  /** The names in `dependencies` and `optionalDependencies`. */
  dependencies: string[];
  optional: Set<string>;
  peers: string[];
  isPlatformBinary: boolean;
};

const Manifest: z.ZodMiniType<Manifest> = z.pipe(
  z.object({
    name: z.string(),
    version: z.string(),
    license: z.optional(
      z.union([
        z.string(),
        z.pipe(
          z.object({ type: z.string() }),
          z.transform((licence) => licence.type),
        ),
      ]),
    ),
    licenses: z.optional(
      z.pipe(
        z.array(z.object({ type: z.string() })),
        z.transform((licences) => licences.map((licence) => licence.type).join(" OR ")),
      ),
    ),
    author: z.catch(z.optional(Person), undefined),
    dependencies: z.optional(Names),
    optionalDependencies: z.optional(Names),
    peerDependencies: z.optional(Names),
    // A platform binary installs only on its own OS and CPU, so the list would differ by machine.
    os: z.optional(z.unknown()),
    cpu: z.optional(z.unknown()),
    libc: z.optional(z.unknown()),
  }),
  z.transform((pkg) => ({
    name: pkg.name,
    key: `${pkg.name}@${pkg.version}`,
    version: pkg.version,
    licence: pkg.license ?? pkg.licenses ?? null,
    author: pkg.author === undefined || pkg.author === "" ? null : pkg.author,
    dependencies: Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies }),
    optional: new Set(Object.keys(pkg.optionalDependencies ?? {})),
    peers: Object.keys(pkg.peerDependencies ?? {}),
    isPlatformBinary: pkg.os !== undefined || pkg.cpu !== undefined || pkg.libc !== undefined,
  })),
);

/** The package.json in `dir`, or an error that names the missing file. */
export function readManifest(tree: Tree, dir: string): Manifest {
  return Manifest.parse(JSON.parse(readRequired(tree, join(dir, "package.json"))));
}

type RootManifest = {
  dependencies?: Record<string, string> | undefined;
  devDependencies?: Record<string, string> | undefined;
};

const RootManifest: z.ZodMiniType<RootManifest> = z.object({
  dependencies: z.optional(Names),
  devDependencies: z.optional(Names),
});

/** The names in one field of the package.json of `root`: by default, the production dependencies. */
export function directDependencies(
  tree: Tree,
  root: string,
  field: keyof RootManifest = "dependencies",
): string[] {
  const manifest = RootManifest.parse(JSON.parse(readRequired(tree, join(root, "package.json"))));
  return Object.keys(manifest[field] ?? {});
}
