import { installedVitePlus, manifestOf, unitManifests } from "./manifests.ts";
import type { Manifest } from "./manifests.ts";
import { satisfies } from "./ranges.ts";
import {
  catalog,
  catalogBlocks,
  dependabotIgnores,
  namedCatalogs,
  uncommentedEntries,
} from "./workspace.ts";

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
  // Its later patches ask for a newer `@expo/ui` than `expo-widgets` takes.
  "expo-router": [],
  "expo-sqlite": [major, minor],
  "@sentry/react-native": [major, minor],
};

/**
 * The Expo SDK's modules that the Starter installs beside those above, as Dependabot's name
 * patterns, and the updates it ignores for them, so none moves to another SDK. `babel-preset-expo`
 * takes none: a later patch asks for a newer `expo-widgets`.
 */
export const starterSdkIgnores: Record<string, string[]> = {
  "expo-*": [major, minor],
  "@expo/*": [major, minor],
  "babel-preset-expo": [],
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

/** The manifests of the root, then of each Package and Tool. */
function repositoryManifests(root: string): Manifest[] {
  return [manifestOf(root), ...unitManifests(root)];
}

function entriesTakenAsCatalog(root: string): string[] {
  const held = catalog(root);
  return repositoryManifests(root).flatMap(({ name, versions }) =>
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
  return Object.entries({ ...oldestSdkIgnores, ...starterSdkIgnores }).flatMap(
    ([name, expected]) => {
      const configured = ignores.get(name);
      if (configured !== undefined && sameList(configured, expected)) {
        return [];
      }
      return [
        `.github/dependabot.yml: ${name} needs ${describeIgnore(expected)}, and has ${describeIgnore(configured)}.`,
      ];
    },
  );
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
  const inManifests = repositoryManifests(root).flatMap(({ name, versions }) =>
    Object.entries(versions)
      .filter(([, version]) => !pinned.test(version))
      .map(
        ([dependency, version]) =>
          `${name}: ${dependency}@${version} is not exact. Pin one version, or list it as \`catalog:\` (ADR 0004).`,
      ),
  );
  const inNamedCatalogs = namedCatalogs(root)
    .filter(({ version }) => !pinned.test(version))
    .map(
      ({ catalog: named, dependency, version }) =>
        `pnpm-workspace.yaml: catalogs.${named}'s ${dependency}@${version} is not exact. Pin one version (ADR 0004).`,
    );
  return [...inManifests, ...inNamedCatalogs];
}

/** A version that takes the default catalog, a named one or a `workspace:` link. */
const takenFromWorkspace = /^(?:catalog|workspace):/;

function starterHoldsNoVersion(root: string): string[] {
  const { name, versions } = manifestOf(root, "starter");
  return Object.entries(versions)
    .filter(([, version]) => !takenFromWorkspace.test(version))
    .map(
      ([dependency, version]) =>
        `${name}: ${dependency}@${version} is a version of the Starter's own. List it as \`catalog:\`, or as \`catalog:starter\` when the default catalog cannot take it (ADR 0022).`,
    );
}

/**
 * A named catalog holds what the default one cannot take, so it names no dependency of the default
 * catalog, and no other version than a manifest that holds the dependency exactly.
 */
function namedCatalogsHoldOneVersion(root: string): string[] {
  const held = catalog(root);
  const manifests = repositoryManifests(root);
  return namedCatalogs(root).flatMap(({ catalog: named, dependency, version }) => {
    const entry = `pnpm-workspace.yaml: catalogs.${named}'s ${dependency}@${version}`;
    if (held.has(dependency)) {
      return [
        `${entry} is a second version of a dependency the catalog holds. Drop it, and list it as \`catalog:\`.`,
      ];
    }
    return manifests.flatMap(({ name, versions }) => {
      const pin = versions[dependency];
      return pin === undefined || pin === version || takenFromWorkspace.test(pin)
        ? []
        : [`${entry} is not the ${dependency}@${pin} that ${name} pins. The two move together.`];
    });
  });
}

/** A pin of the repository: where it is, what it says, and the dependency it pins. */
type Pin = { where: string; dependency: string; version: string };

function pinsOf(root: string): Pin[] {
  const inCatalog = [...catalog(root)].map(([dependency, version]) => ({
    where: "pnpm-workspace.yaml: the catalog's",
    dependency,
    version,
  }));
  const inNamedCatalogs = namedCatalogs(root).map(({ catalog: named, dependency, version }) => ({
    where: `pnpm-workspace.yaml: catalogs.${named}'s`,
    dependency,
    version,
  }));
  const inManifests = repositoryManifests(root).flatMap(({ name, versions, peers }) => [
    ...Object.entries(versions).map(([dependency, version]) => ({
      where: `${name}:`,
      dependency,
      version,
    })),
    ...Object.entries(peers).map(([dependency, version]) => ({
      where: `${name}: the peer`,
      dependency,
      version,
    })),
  ]);
  return [...inCatalog, ...inNamedCatalogs, ...inManifests];
}

/**
 * A pin follows Vite+ when it names a dependency of the installed vite-plus: it must be the version
 * vite-plus depends on, whose leading `=` it drops. `catalog:` and `workspace:` pin nothing here.
 */
function pinsFollowVitePlus(root: string): string[] {
  const vitePlus = installedVitePlus(root);
  const catalogued = catalog(root).get("vite-plus");
  if (catalogued !== vitePlus.version) {
    return [
      `node_modules: vite-plus@${vitePlus.version} is installed, and the catalog pins ${catalogued ?? "none"}. Run \`pnpm install\`.`,
    ];
  }
  const follows = new Map(
    Object.entries(vitePlus.dependencies).map(([name, version]) => [
      name,
      version.replace(/^=/, ""),
    ]),
  );
  return pinsOf(root).flatMap(({ where, dependency, version }) => {
    const expected = follows.get(dependency);
    return expected === undefined || expected === version || takenFromWorkspace.test(version)
      ? []
      : [
          `${where} ${dependency}@${version} is not the ${dependency}@${expected} that vite-plus@${vitePlus.version} depends on. A pin that follows Vite+ moves with it.`,
        ];
  });
}

function workspaceEntriesCarryReasons(root: string): string[] {
  return uncommentedEntries(root).map(
    (entry) =>
      `pnpm-workspace.yaml: ${entry} has no comment above it. Say why it exists and when it goes.`,
  );
}

/** An app reads the breaks of a bump in the unit's changelog, which npm packs only when `files` lists it. */
function publicUnitsShipChangelog(root: string): string[] {
  return unitManifests(root)
    .filter((manifest) => !manifest.private && !manifest.files.includes("CHANGELOG.md"))
    .map(
      ({ name }) =>
        `${name}: is published, and its \`files\` does not list CHANGELOG.md. Add it, so a bump's breaks read in node_modules.`,
    );
}

/** What breaks the repository's manifest, catalog and Dependabot policy; empty when it holds. */
export function checkCatalog(root: string): string[] {
  return [
    ...oldestSdkBlock(root),
    ...entriesTakenAsCatalog(root),
    ...fixtureInstallsPeers(root),
    ...dependabotHoldsSdk(root),
    ...peerRangesTakeCatalogVersions(root),
    ...packagesDependOnAppOwned(root),
    ...versionsArePinned(root),
    ...starterHoldsNoVersion(root),
    ...namedCatalogsHoldOneVersion(root),
    ...pinsFollowVitePlus(root),
    ...workspaceEntriesCarryReasons(root),
    ...publicUnitsShipChangelog(root),
  ];
}
