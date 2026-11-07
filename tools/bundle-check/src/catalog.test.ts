import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";
import * as z from "zod/mini";

/** Foundation's root, two levels above this Tool. */
const root = fileURLToPath(new URL("../../../", import.meta.url));

const versionsSchema = z.optional(z.record(z.string(), z.string()));

const manifestSchema = z.object({
  name: z.string(),
  private: z.optional(z.boolean()),
  dependencies: versionsSchema,
  devDependencies: versionsSchema,
  peerDependencies: versionsSchema,
});

const major = "version-update:semver-major";
const minor = "version-update:semver-minor";

/**
 * Each dependency the units install at the version of the oldest Expo SDK the Packages support, and
 * the updates Dependabot ignores for it, so none moves off that SDK; an empty list ignores them all.
 */
const oldestSdkIgnores: Record<string, string[]> = {
  react: [],
  "react-dom": [],
  "react-native": [],
  "react-native-reanimated": [],
  "react-native-keyboard-controller": [],
  "react-native-svg": [],
  "react-native-worklets": [],
  "react-native-gesture-handler": [major, minor],
  "react-native-safe-area-context": [major, minor],
  "react-native-screens": [major, minor],
  "@types/react": [major, minor],
  "@types/react-dom": [major, minor],
  expo: [],
  "expo-blur": [],
  "expo-router": [],
  "expo-sqlite": [],
};

/** A blank line or one that holds only a comment, in a YAML file. */
const blankOrComment = /^\s*(?:#.*)?$/;

/** What a `package.json` says about its dependencies. */
type Manifest = {
  name: string;
  private: boolean;
  /** The version it installs each of its dependencies at, dev ones included. */
  versions: Record<string, string>;
  /** The range each of its peers takes. */
  peers: Record<string, string>;
};

function readManifest(dir: string): Manifest {
  const path = join(dir, "package.json");
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  return {
    name: manifest.name,
    private: manifest.private === true,
    versions: { ...manifest.dependencies, ...manifest.devDependencies },
    peers: manifest.peerDependencies ?? {},
  };
}

function manifestsIn(group: "packages" | "tools"): Manifest[] {
  return readdirSync(join(root, group))
    .map((name) => join(root, group, name))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => readManifest(dir));
}

/** How the comment that opens the catalog's block of the oldest supported Expo SDK begins. */
const oldestSdkComment = "The versions of the oldest Expo SDK the Packages support";

/**
 * A run of entries in the default catalog, version by name, and the comment lines above it joined
 * by spaces.
 */
type CatalogBlock = { comment: string; versions: Map<string, string> };

/** The blocks of the default catalog of `pnpm-workspace.yaml`, in order. */
function catalogBlocks(): CatalogBlock[] {
  const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  // Its indented lines, blank and comment lines among them, up to the next top-level line.
  const lines = /^catalog:\n((?:(?: .*)?\n)+)/m.exec(workspace)?.[1]?.split("\n") ?? [];
  const blocks: CatalogBlock[] = [];
  let current: CatalogBlock = { comment: "", versions: new Map() };
  for (const line of lines) {
    const comment = /^ *# ?(.*)$/.exec(line)?.[1];
    if (comment !== undefined) {
      if (current.versions.size > 0) {
        blocks.push(current);
        current = { comment: "", versions: new Map() };
      }
      current.comment = current.comment === "" ? comment : `${current.comment} ${comment}`;
    } else if (!blankOrComment.test(line)) {
      const entry = /^ +"?([^\s"#:]+)"?: (\S+)$/.exec(line);
      if (entry?.[1] === undefined || entry[2] === undefined) {
        throw new Error(`The catalog holds a line that is not \`name: version\`: ${line}`);
      }
      current.versions.set(entry[1], entry[2]);
    }
  }
  if (current.versions.size > 0) {
    blocks.push(current);
  }
  return blocks;
}

/** The version the default catalog of `pnpm-workspace.yaml` holds each name at. */
function catalog(): Map<string, string> {
  return new Map(catalogBlocks().flatMap(({ versions }) => [...versions]));
}

/**
 * The update types each `ignore` entry of `.github/dependabot.yml` names, by dependency; an empty
 * list ignores every update.
 */
function dependabotIgnores(): Map<string, string[]> {
  const config = readFileSync(join(root, ".github", "dependabot.yml"), "utf8");
  const ignores = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of config.split("\n")) {
    const name = /^ +- dependency-name: "([^"]+)"$/.exec(line)?.[1];
    if (name !== undefined) {
      current = name;
      ignores.set(name, []);
    } else if (current !== undefined && /^ +update-types:/.test(line)) {
      const types = /^ +update-types: \[(.*)\]$/.exec(line)?.[1];
      if (types === undefined) {
        throw new Error(`Dependabot's \`update-types\` is not one \`[...]\` line: ${line}`);
      }
      ignores.set(
        current,
        [...types.matchAll(/"([^"]+)"/g)].flatMap((type) => type[1] ?? []),
      );
    } else if (!blankOrComment.test(line)) {
      current = undefined;
    }
  }
  return ignores;
}

type Version = [major: number, minor: number, patch: number];

/** -1, 0 or 1 as `a` comes before, equals or comes after `b`. */
function compare(a: Version, b: Version): number {
  for (const [index, part] of a.entries()) {
    const other = b[index] ?? 0;
    if (part !== other) {
      return part < other ? -1 : 1;
    }
  }
  return 0;
}

/** An exact `x.y.z` version; any other form throws. */
function parseVersion(version: string): Version {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (match === null) {
    throw new Error(`Not an exact \`x.y.z\` version: ${version}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/**
 * Whether the exact `version` lies in `range`, which is `^x.y.z` or `>=x.y[.z]`, the two forms the
 * peer ranges of catalog entries use; any other form throws, so a new one gets handled on purpose.
 */
function satisfies(version: string, range: string): boolean {
  const parsed = parseVersion(version);
  const caret = /^\^(\d+\.\d+\.\d+)$/.exec(range)?.[1];
  if (caret !== undefined) {
    const floor = parseVersion(caret);
    const [floorMajor, floorMinor, floorPatch] = floor;
    // The first part that is not 0 may not move: 0.x moves by patch only, 0.0.x not at all.
    const ceiling: Version =
      floorMajor > 0
        ? [floorMajor + 1, 0, 0]
        : floorMinor > 0
          ? [0, floorMinor + 1, 0]
          : [0, 0, floorPatch + 1];
    return compare(parsed, floor) >= 0 && compare(parsed, ceiling) < 0;
  }
  const atLeast = /^>=(\d+)\.(\d+)(?:\.(\d+))?$/.exec(range);
  if (atLeast !== null) {
    const floor: Version = [Number(atLeast[1]), Number(atLeast[2]), Number(atLeast[3] ?? 0)];
    return compare(parsed, floor) >= 0;
  }
  throw new Error(`A peer range of a form this test does not parse: ${range}`);
}

test("the catalog's oldest-SDK block holds the versions of the oldest supported Expo SDK and no other", () => {
  const blocks = catalogBlocks().filter(({ comment }) => comment.startsWith(oldestSdkComment));

  expect(blocks.map(({ versions }) => [...versions.keys()].sort())).toEqual([
    Object.keys(oldestSdkIgnores).sort(),
  ]);
});

test("every manifest that lists a dependency the catalog holds takes it as `catalog:`", () => {
  const held = catalog();
  const manifests = [readManifest(root), ...manifestsIn("packages"), ...manifestsIn("tools")];
  const pinnedElsewhere = manifests.flatMap(({ name, versions }) =>
    Object.entries(versions)
      .filter(([dependency, version]) => held.has(dependency) && version !== "catalog:")
      .map(([dependency, version]) => `${name}: ${dependency}@${version}`),
  );

  expect(pinnedElsewhere).toEqual([]);
});

test("the fixture installs each peer of a public Package from the catalog", () => {
  const fixture = readManifest(join(root, "tools", "bundle-check"));
  const peers = manifestsIn("packages")
    .filter((manifest) => !manifest.private)
    .flatMap((manifest) => Object.keys(manifest.peers));
  const notFromCatalog = [...new Set(peers)].filter(
    (peer) => fixture.versions[peer] !== "catalog:",
  );

  expect(notFromCatalog).toEqual([]);
});

test("Dependabot keeps each version of the oldest supported Expo SDK on that SDK", () => {
  const ignores = dependabotIgnores();
  const configured = Object.fromEntries(
    Object.keys(oldestSdkIgnores).map((name) => [name, ignores.get(name) ?? "(updated freely)"]),
  );

  expect(configured).toEqual(oldestSdkIgnores);
});

test("each catalog version lies in every peer range that names it, in each Package and Tool", () => {
  const held = catalog();
  const outside = [...manifestsIn("packages"), ...manifestsIn("tools")].flatMap(({ name, peers }) =>
    Object.entries(peers).flatMap(([peer, range]) => {
      const version = held.get(peer);
      return version === undefined || satisfies(version, range)
        ? []
        : [`${name}: ${peer}@${version} is outside its peer range ${range}`];
    }),
  );

  expect(outside).toEqual([]);
});

test("a caret range takes its version up to the next major, the next minor on 0.x, the next patch on 0.0.x", () => {
  expect(satisfies("5.105.0", "^5.0.0")).toBe(true);
  expect(satisfies("6.0.0", "^5.0.0")).toBe(false);
  expect(satisfies("4.85.1", "^4.78.0")).toBe(true);
  expect(satisfies("4.77.9", "^4.78.0")).toBe(false);
  expect(satisfies("0.45.4", "^0.45.0")).toBe(true);
  expect(satisfies("0.46.0", "^0.45.0")).toBe(false);
  expect(satisfies("0.44.9", "^0.45.0")).toBe(false);
  expect(satisfies("0.0.3", "^0.0.3")).toBe(true);
  expect(satisfies("0.0.4", "^0.0.3")).toBe(false);
});

test("a `>=` range takes its version and every later one", () => {
  expect(satisfies("0.86.3", ">=0.86")).toBe(true);
  expect(satisfies("1.0.0", ">=0.86")).toBe(true);
  expect(satisfies("0.85.9", ">=0.86")).toBe(false);
  expect(satisfies("57.0.24", ">=57.0.0")).toBe(true);
  expect(satisfies("56.9.9", ">=57.0.0")).toBe(false);
});

test("a range or a version of another form throws, so a new form is handled on purpose", () => {
  for (const range of ["~1.2.3", "1.89.0", "^1.0", ">=1", ">=1.0 <2.0.0", "^1.0.0 || ^2.0.0"]) {
    expect(() => satisfies("1.0.0", range), range).toThrow(range);
  }
  for (const version of ["1.0", "1.0.0-beta.1", "npm:vite@1.0.0", "^1.0.0"]) {
    expect(() => satisfies(version, "^1.0.0"), version).toThrow(version);
  }
});
