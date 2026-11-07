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
  peers: string[];
};

function readManifest(dir: string): Manifest {
  const path = join(dir, "package.json");
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  return {
    name: manifest.name,
    private: manifest.private === true,
    versions: { ...manifest.dependencies, ...manifest.devDependencies },
    peers: Object.keys(manifest.peerDependencies ?? {}),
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

/** A run of names in the default catalog, and the comment lines above it joined by spaces. */
type CatalogBlock = { comment: string; names: string[] };

/** The blocks of the default catalog of `pnpm-workspace.yaml`, in order. */
function catalogBlocks(): CatalogBlock[] {
  const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  // Its indented lines, blank and comment lines among them, up to the next top-level line.
  const lines = /^catalog:\n((?:(?: .*)?\n)+)/m.exec(workspace)?.[1]?.split("\n") ?? [];
  const blocks: CatalogBlock[] = [];
  let current: CatalogBlock = { comment: "", names: [] };
  for (const line of lines) {
    const comment = /^ *# ?(.*)$/.exec(line)?.[1];
    if (comment !== undefined) {
      if (current.names.length > 0) {
        blocks.push(current);
        current = { comment: "", names: [] };
      }
      current.comment = current.comment === "" ? comment : `${current.comment} ${comment}`;
    } else if (!blankOrComment.test(line)) {
      const name = /^ +"?([^\s"#:]+)"?: \S+$/.exec(line)?.[1];
      if (name === undefined) {
        throw new Error(`The catalog holds a line that is not \`name: version\`: ${line}`);
      }
      current.names.push(name);
    }
  }
  if (current.names.length > 0) {
    blocks.push(current);
  }
  return blocks;
}

/** The names the default catalog of `pnpm-workspace.yaml` holds. */
function catalog(): Set<string> {
  return new Set(catalogBlocks().flatMap(({ names }) => names));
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

test("the catalog's oldest-SDK block holds the versions of the oldest supported Expo SDK and no other", () => {
  const blocks = catalogBlocks().filter(({ comment }) => comment.startsWith(oldestSdkComment));

  expect(blocks.map(({ names }) => [...names].sort())).toEqual([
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
    .flatMap((manifest) => manifest.peers);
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
