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
const Manifest = z.pipe(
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
    // A peer counts: a package can ship that only a peer, an optional one too, installs.
    dependencies: Object.keys({
      ...pkg.dependencies,
      ...pkg.optionalDependencies,
      ...pkg.peerDependencies,
    }),
    /** The dependencies that may be missing: whether a peer has to be there is the installer's check. */
    optional: new Set([
      ...Object.keys(pkg.optionalDependencies ?? {}),
      ...Object.keys(pkg.peerDependencies ?? {}).filter(
        (name) => !(name in (pkg.dependencies ?? {})),
      ),
    ]),
    isPlatformBinary: pkg.os !== undefined || pkg.cpu !== undefined || pkg.libc !== undefined,
  })),
);

export type Manifest = z.infer<typeof Manifest>;

/** The package.json in `dir`, or an error that names the missing file. */
export function readManifest(tree: Tree, dir: string): Manifest {
  return Manifest.parse(JSON.parse(readRequired(tree, join(dir, "package.json"))));
}

const RootManifest = z.object({ dependencies: z.optional(Names) });

/** The names of the production dependencies in the package.json of `root`. */
export function directDependencies(tree: Tree, root: string): string[] {
  const manifest = RootManifest.parse(JSON.parse(readRequired(tree, join(root, "package.json"))));
  return Object.keys(manifest.dependencies ?? {});
}
