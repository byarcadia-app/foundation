import { manifestOf, unitManifests } from "./manifests.ts";
import { satisfies } from "./ranges.ts";
import { catalog, catalogBlocks, dependabotIgnores, uncommentedEntries } from "./workspace.ts";

const major = "version-update:semver-major";
const minor = "version-update:semver-minor";

/**
 * Each dependency the units install at the version of the oldest Expo SDK the Packages support, and
 * the updates Dependabot ignores for it, so none moves off that SDK; an empty list ignores them all.
 */
export const oldestSdkIgnores: Record<string, string[]> = {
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
  expo: [major, minor],
  "expo-blur": [major, minor],
  "expo-router": [major, minor],
  "expo-sqlite": [major, minor],
  "@sentry/react-native": [major, minor],
};

/** How the comment that opens the catalog's block of the oldest supported Expo SDK begins. */
export const oldestSdkComment = "The versions of the oldest Expo SDK the Packages support";

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

function oldestSdkBlock(root: string): string[] {
  const blocks = catalogBlocks(root).filter(({ comment }) => comment.startsWith(oldestSdkComment));
  const expected = Object.keys(oldestSdkIgnores).sort();
  const held = blocks.map(({ versions }) => [...versions.keys()].sort());
  if (held.length === 1 && sameList(held[0] ?? [], expected)) {
    return [];
  }
  const found = held.map((names) => `[${names.join(", ")}]`).join(" ");
  return [
    `pnpm-workspace.yaml: the catalog needs one block, opened by the comment "${oldestSdkComment}", that holds exactly ${expected.join(", ")}. It has ${held.length}: ${found}.`,
  ];
}

function entriesTakenAsCatalog(root: string): string[] {
  const held = catalog(root);
  return [manifestOf(root), ...unitManifests(root)].flatMap(({ name, versions }) =>
    Object.entries(versions)
      .filter(([dependency, version]) => held.has(dependency) && version !== "catalog:")
      .map(
        ([dependency, version]) =>
          `${name}: ${dependency}@${version} is in the catalog of pnpm-workspace.yaml. List it as \`catalog:\`.`,
      ),
  );
}

function fixtureInstallsPeers(root: string): string[] {
  const fixture = manifestOf(root, "tools/bundle-check");
  const peers = unitManifests(root, ["packages"])
    .filter((manifest) => !manifest.private)
    .flatMap((manifest) => Object.keys(manifest.peers));
  return [...new Set(peers)]
    .filter((peer) => fixture.versions[peer] !== "catalog:")
    .map(
      (peer) =>
        `tools/bundle-check: ${peer}, a peer of a public Package, is not in its devDependencies as \`catalog:\`.`,
    );
}

function describeIgnore(types: string[] | undefined): string {
  if (types === undefined) {
    return "no ignore entry";
  }
  return types.length === 0 ? "every update ignored" : `${types.join(", ")} ignored`;
}

function dependabotHoldsSdk(root: string): string[] {
  const ignores = dependabotIgnores(root);
  return Object.entries(oldestSdkIgnores).flatMap(([name, expected]) => {
    const configured = ignores.get(name);
    if (configured !== undefined && sameList(configured, expected)) {
      return [];
    }
    return [
      `.github/dependabot.yml: ${name} needs ${describeIgnore(expected)}, and has ${describeIgnore(configured)}.`,
    ];
  });
}

function peerRangesTakeCatalogVersions(root: string): string[] {
  const held = catalog(root);
  return unitManifests(root).flatMap(({ name, peers }) =>
    Object.entries(peers).flatMap(([peer, range]) => {
      const version = held.get(peer);
      return version === undefined || satisfies(version, range)
        ? []
        : [`${name}: ${peer}@${version} is outside its peer range ${range}.`];
    }),
  );
}

/** The modules the Consumer App owns: a Package reaches them through a callback, never a dependency. */
const appOwned = ["analytics", "error-reporting", "storage"].map(
  (name) => `@byarcadia-app/${name}`,
);

function packagesDependOnAppOwned(root: string): string[] {
  return unitManifests(root, ["packages"]).flatMap(({ name, runtime, peers }) =>
    appOwned
      .filter((module) => runtime.includes(module) || module in peers)
      .map(
        (module) =>
          `${name}: lists ${module} in dependencies or peerDependencies. The Consumer App owns it; a Package reports through a callback (ADR 0007).`,
      ),
  );
}

/** A version that names one release, a `workspace:` link or the catalog. */
const pinned = /^(?:\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?|workspace:.+|catalog:)$/;

function versionsArePinned(root: string): string[] {
  return [manifestOf(root), ...unitManifests(root)].flatMap(({ name, versions }) =>
    Object.entries(versions)
      .filter(([, version]) => !pinned.test(version))
      .map(
        ([dependency, version]) =>
          `${name}: ${dependency}@${version} is not exact. Pin one version, or list it as \`catalog:\` (ADR 0004).`,
      ),
  );
}

function workspaceEntriesCarryReasons(root: string): string[] {
  return uncommentedEntries(root).map(
    (entry) =>
      `pnpm-workspace.yaml: ${entry} has no comment above it. Say why it exists and when it goes.`,
  );
}

/** What breaks the repository's catalog and Dependabot policy; empty when it holds. */
export function checkCatalog(root: string): string[] {
  return [
    ...oldestSdkBlock(root),
    ...entriesTakenAsCatalog(root),
    ...fixtureInstallsPeers(root),
    ...dependabotHoldsSdk(root),
    ...peerRangesTakeCatalogVersions(root),
    ...packagesDependOnAppOwned(root),
    ...versionsArePinned(root),
    ...workspaceEntriesCarryReasons(root),
  ];
}
