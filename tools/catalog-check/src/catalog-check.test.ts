import { expect, test } from "vite-plus/test";

import {
  dependabot,
  installedVitePlus,
  repository,
  workspace,
  write,
  writeManifest,
} from "#test/fixture.ts";

import { checkCatalog, oldestSdkIgnores } from "./catalog-check.ts";

test("a repository that follows the policy has no problem", () => {
  expect(checkCatalog(repository())).toEqual([]);
});

test("a catalog whose oldest-SDK block misses a dependency fails", () => {
  const root = repository();
  const { react: _react, ...sdk } = oldestSdkIgnores;
  write(root, "pnpm-workspace.yaml", workspace({ zod: "4.6.7" }, sdk));

  expect(checkCatalog(root)).toEqual([
    expect.stringContaining("pnpm-workspace.yaml: the catalog needs one block"),
  ]);
});

test("a manifest that pins a dependency the catalog holds fails, naming the manifest", () => {
  const root = repository();
  writeManifest(root, "packages/b/package.json", {
    name: "@fixture/b",
    devDependencies: { zod: "4.6.7" },
  });

  expect(checkCatalog(root)).toEqual([
    "@fixture/b: zod@4.6.7 is in the catalog of pnpm-workspace.yaml. List it as `catalog:`.",
  ]);
});

test("a version the Starter's manifest holds itself fails", () => {
  const root = repository();
  writeManifest(root, "starter/package.json", {
    name: "@fixture/starter",
    devDependencies: {
      zod: "4.6.7",
      left: "1.2.3",
      right: "catalog:starter",
      linked: "workspace:*",
    },
  });

  expect(checkCatalog(root)).toEqual([
    "@fixture/starter: zod@4.6.7 is a version of the Starter's own. List it as `catalog:`, or as `catalog:starter` when the default catalog cannot take it (ADR 0022).",
    "@fixture/starter: left@1.2.3 is a version of the Starter's own. List it as `catalog:`, or as `catalog:starter` when the default catalog cannot take it (ADR 0022).",
  ]);
});

test("the fixture of the bundle check must install each peer of a public Package from the catalog", () => {
  const root = repository();
  writeManifest(root, "tools/bundle-check/package.json", { name: "@fixture/bundle-check" });

  expect(checkCatalog(root)).toEqual([
    "tools/bundle-check: zod, a peer of a public Package, is not in its devDependencies as `catalog:`.",
  ]);
});

test("the peer of a private Package needs no place in the fixture", () => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    private: true,
    peerDependencies: { zod: "^4.0.0" },
  });
  writeManifest(root, "tools/bundle-check/package.json", { name: "@fixture/bundle-check" });

  expect(checkCatalog(root)).toEqual([]);
});

test("Dependabot that updates a dependency of the oldest SDK freely fails", () => {
  const root = repository();
  const { expo: _expo, ...ignores } = oldestSdkIgnores;
  write(root, ".github/dependabot.yml", dependabot(ignores));

  expect(checkCatalog(root)).toEqual([
    ".github/dependabot.yml: expo needs version-update:semver-major, version-update:semver-minor ignored, and has no ignore entry.",
  ]);
});

test("Dependabot that holds an Expo module or Sentry at its version, not its patch line, fails", () => {
  const root = repository();
  write(
    root,
    ".github/dependabot.yml",
    dependabot({ ...oldestSdkIgnores, "expo-sqlite": [], "@sentry/react-native": [] }),
  );

  expect(checkCatalog(root)).toEqual([
    ".github/dependabot.yml: expo-sqlite needs version-update:semver-major, version-update:semver-minor ignored, and has every update ignored.",
    ".github/dependabot.yml: @sentry/react-native needs version-update:semver-major, version-update:semver-minor ignored, and has every update ignored.",
  ]);
});

test("Dependabot that ignores fewer update types than the policy names fails", () => {
  const root = repository();
  write(
    root,
    ".github/dependabot.yml",
    dependabot({ ...oldestSdkIgnores, "react-native-screens": ["version-update:semver-major"] }),
  );

  expect(checkCatalog(root)).toEqual([
    ".github/dependabot.yml: react-native-screens needs version-update:semver-major, version-update:semver-minor ignored, and has version-update:semver-major ignored.",
  ]);
});

test("Dependabot that updates an Expo module of the Starter past its SDK fails", () => {
  const root = repository();
  write(root, ".github/dependabot.yml", dependabot(oldestSdkIgnores, {}));

  expect(checkCatalog(root)).toEqual([
    ".github/dependabot.yml: expo-* needs version-update:semver-major, version-update:semver-minor ignored, and has no ignore entry.",
    ".github/dependabot.yml: @expo/* needs version-update:semver-major, version-update:semver-minor ignored, and has no ignore entry.",
    ".github/dependabot.yml: babel-preset-expo needs every update ignored, and has no ignore entry.",
  ]);
});

test("a catalog version outside the peer range of a unit fails", () => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    peerDependencies: { zod: "^3.0.0" },
  });

  expect(checkCatalog(root)).toEqual(["@fixture/a: zod@4.6.7 is outside its peer range ^3.0.0."]);
});

test("a peer range of a form the check does not parse throws", () => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    peerDependencies: { zod: "~4.0.0" },
  });

  expect(() => checkCatalog(root)).toThrow("~4.0.0");
});

test.each([
  ["dependencies", { dependencies: { "@byarcadia-app/storage": "workspace:*" } }],
  ["peerDependencies", { peerDependencies: { "@byarcadia-app/analytics": "^1.0.0" } }],
])("a Package that lists an app-owned module in %s fails", (_field, fields) => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", { name: "@fixture/a", private: true, ...fields });

  expect(checkCatalog(root)).toEqual([
    expect.stringMatching(/^@fixture\/a: lists @byarcadia-app\//),
  ]);
});

test("a Package may list an app-owned module in devDependencies", () => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    devDependencies: { "@byarcadia-app/storage": "workspace:*" },
  });

  expect(checkCatalog(root)).toEqual([]);
});

test("a manifest version that is not exact, `workspace:` or `catalog:` fails", () => {
  const root = repository();
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    devDependencies: {
      left: "^1.2.3",
      right: "1.2.3",
      linked: "workspace:*",
      beta: "2.0.0-beta.1",
    },
  });

  expect(checkCatalog(root)).toEqual([
    "@fixture/a: left@^1.2.3 is not exact. Pin one version, or list it as `catalog:` (ADR 0004).",
  ]);
});

test("an exclusion or an override with no comment above it fails", () => {
  const root = repository();
  const body = workspace({ zod: "4.6.7" });
  write(
    root,
    "pnpm-workspace.yaml",
    `${body}minimumReleaseAgeExclude:\n  - bare\ntrustPolicyExclude:\n  # Why.\n  - ok@1.0.0\n  - second@1.0.0\noverrides:\n  # Why.\n  fine: 1.0.0\n  loose: 1.0.0\n`,
  );

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: minimumReleaseAgeExclude: bare has no comment above it. Say why it exists and when it goes.",
    "pnpm-workspace.yaml: trustPolicyExclude: second@1.0.0 has no comment above it. Say why it exists and when it goes.",
    "pnpm-workspace.yaml: overrides: loose has no comment above it. Say why it exists and when it goes.",
  ]);
});

test("a comment above the key covers the first exclusion under it", () => {
  const root = repository();
  const body = workspace({ zod: "4.6.7" });
  write(root, "pnpm-workspace.yaml", `${body}# Why.\nminimumReleaseAgeExclude:\n  - covered\n`);

  expect(checkCatalog(root)).toEqual([]);
});

test("a dependency or peer that follows Vite+ at another version than vite-plus depends on fails", () => {
  const root = repository();
  writeManifest(root, "tools/lint/package.json", {
    name: "@fixture/lint",
    devDependencies: { oxlint: "1.94.0" },
    peerDependencies: { oxlint: "1.92.0" },
  });

  expect(checkCatalog(root)).toEqual([
    "@fixture/lint: oxlint@1.94.0 is not the oxlint@1.93.0 that vite-plus@1.6.0 depends on. A pin that follows Vite+ moves with it.",
    "@fixture/lint: the peer oxlint@1.92.0 is not the oxlint@1.93.0 that vite-plus@1.6.0 depends on. A pin that follows Vite+ moves with it.",
  ]);
});

test("a catalog entry that follows Vite+ at another version than vite-plus depends on fails", () => {
  const root = repository();
  write(
    root,
    "pnpm-workspace.yaml",
    workspace({ zod: "4.6.7", vite: "npm:@voidzero-dev/vite-plus-core@1.5.0" }),
  );

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: the catalog's vite@npm:@voidzero-dev/vite-plus-core@1.5.0 is not the vite@npm:@voidzero-dev/vite-plus-core@1.6.0 that vite-plus@1.6.0 depends on. A pin that follows Vite+ moves with it.",
  ]);
});

test("a catalog that pins another vite-plus than the installed one asks for an install", () => {
  const root = repository();
  write(root, "node_modules/vite-plus/package.json", installedVitePlus("1.5.0"));

  expect(checkCatalog(root)).toEqual([
    "node_modules: vite-plus@1.5.0 is installed, and the catalog pins 1.6.0. Run `pnpm install`.",
  ]);
});

/** The fixture's workspace file with `catalogs.starter` holding `entries`. */
function starterCatalog(entries: string): string {
  return `${workspace({ zod: "4.6.7" })}catalogs:\n  # Why.\n  starter:\n${entries}`;
}

test("a named catalog entry that follows Vite+ at another version than vite-plus depends on fails", () => {
  const root = repository();
  write(root, "pnpm-workspace.yaml", starterCatalog("    oxlint: 1.92.0\n"));
  writeManifest(root, "tools/lint/package.json", { name: "@fixture/lint" });

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: catalogs.starter's oxlint@1.92.0 is not the oxlint@1.93.0 that vite-plus@1.6.0 depends on. A pin that follows Vite+ moves with it.",
  ]);
});

test("a named catalog that holds a dependency of the default catalog fails", () => {
  const root = repository();
  write(root, "pnpm-workspace.yaml", starterCatalog('    "zod": 4.6.6\n'));

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: catalogs.starter's zod@4.6.6 is a second version of a dependency the catalog holds. Drop it, and list it as `catalog:`.",
  ]);
});

test("a named catalog at another version than a manifest pins fails, naming the manifest", () => {
  const root = repository();
  write(root, "pnpm-workspace.yaml", starterCatalog("    left: 1.2.4\n"));
  writeManifest(root, "package.json", { name: "root", devDependencies: { left: "1.2.3" } });

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: catalogs.starter's left@1.2.4 is not the left@1.2.3 that root pins. The two move together.",
  ]);
});

test("a named catalog entry that is not exact fails", () => {
  const root = repository();
  write(root, "pnpm-workspace.yaml", starterCatalog("    only: ^1.0.0\n"));

  expect(checkCatalog(root)).toEqual([
    "pnpm-workspace.yaml: catalogs.starter's only@^1.0.0 is not exact. Pin one version (ADR 0004).",
  ]);
});

test("a named catalog may hold a dependency only the Starter uses, or the version a manifest pins", () => {
  const root = repository();
  write(root, "pnpm-workspace.yaml", starterCatalog("    only: 1.0.0\n    left: 1.2.3\n"));
  writeManifest(root, "package.json", { name: "root", devDependencies: { left: "1.2.3" } });
  writeManifest(root, "starter/package.json", {
    name: "@fixture/starter",
    devDependencies: { only: "catalog:starter", left: "catalog:starter" },
  });

  expect(checkCatalog(root)).toEqual([]);
});

test("a published unit whose `files` leaves CHANGELOG.md out fails, a private one passes", () => {
  const root = repository();
  writeManifest(root, "packages/b/package.json", { name: "@fixture/b", files: ["dist"] });
  writeManifest(root, "tools/c/package.json", { name: "@fixture/c", private: true, files: [] });

  expect(checkCatalog(root)).toEqual([
    "@fixture/b: is published, and its `files` does not list CHANGELOG.md. Add it, so a bump's breaks read in node_modules.",
  ]);
});
