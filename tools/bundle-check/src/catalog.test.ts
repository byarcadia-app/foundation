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

/** The names the default catalog of `pnpm-workspace.yaml` holds. */
function catalog(): Set<string> {
  const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  // Its indented lines, blank and comment lines among them, up to the next top-level line.
  const block = /^catalog:\n((?:(?: .*)?\n)+)/m.exec(workspace)?.[1] ?? "";
  const entries = block.split("\n").filter((line) => !/^\s*(?:#.*)?$/.test(line));
  return new Set(
    entries.map((line) => {
      const name = /^ +"?([^\s"#:]+)"?: \S+$/.exec(line)?.[1];
      if (name === undefined) {
        throw new Error(`The catalog holds a line that is not \`name: version\`: ${line}`);
      }
      return name;
    }),
  );
}

test("the catalog holds the six dependencies whose versions a Package is tested on", () => {
  expect([...catalog()]).toEqual(
    expect.arrayContaining([
      "react",
      "react-dom",
      "react-native",
      "react-native-reanimated",
      "@types/react",
      "@types/react-dom",
    ]),
  );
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
