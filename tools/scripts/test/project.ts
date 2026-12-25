import type { Tree } from "#src/licences/tree.ts";

export const ROOT = "/project";

export type Manifest = {
  name?: string;
  version?: string;
  license?: string;
  author?: string | { name: string };
  os?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional: boolean }>;
};

export type FixturePackage = {
  /** The directory from the root, such as `node_modules/app`. */
  dir: string;
  manifest: Manifest;
  licence?: string;
  notice?: string;
  /** Other files of the package, by name. */
  extra?: Record<string, string>;
};

/** A project in memory under `ROOT`, with `node_modules` laid out as the hoisted linker installs it. */
export function project(
  manifest: Manifest,
  packages: FixturePackage[],
  extra: Record<string, string> = {},
): Tree & { written: Map<string, string> } {
  const files = new Map<string, string>([[`${ROOT}/package.json`, JSON.stringify(manifest)]]);
  for (const pkg of packages) {
    files.set(`${ROOT}/${pkg.dir}/package.json`, JSON.stringify(pkg.manifest));
    if (pkg.licence !== undefined) {
      files.set(`${ROOT}/${pkg.dir}/LICENSE`, pkg.licence);
    }
    if (pkg.notice !== undefined) {
      files.set(`${ROOT}/${pkg.dir}/NOTICE`, pkg.notice);
    }
    for (const [name, text] of Object.entries(pkg.extra ?? {})) {
      files.set(`${ROOT}/${pkg.dir}/${name}`, text);
    }
  }
  for (const [path, text] of Object.entries(extra)) {
    files.set(`${ROOT}/${path}`, text);
  }
  const under = (dir: string): string[] => [...files.keys()].filter((p) => p.startsWith(`${dir}/`));
  return {
    written: files,
    read: (path) => files.get(path) ?? null,
    files: (dir) =>
      under(dir)
        .map((path) => path.slice(dir.length + 1))
        .filter((name) => !name.includes("/")),
    realpath: (dir) => (under(dir).length > 0 ? dir : null),
    write: (path, text) => {
      files.set(path, text);
    },
  };
}

export const MIT = (holder: string): string =>
  `MIT License\n\nCopyright (c) ${holder}\n\nPermission is granted.`;

/** The standard texts of `ISC`, `MIT` and `Apache-2.0`, which the fixtures name, under `standard/`. */
export const STANDARD_TEXTS: Record<string, string> = {
  "assets/acknowledgements/standard/ISC.txt": "ISC License\n\nPermission to use, copy, modify.",
  "assets/acknowledgements/standard/MIT.txt": "MIT License\n\nPermission is hereby granted.",
  "assets/acknowledgements/standard/Apache-2.0.txt": "Apache License\n\nTERMS AND CONDITIONS",
};
