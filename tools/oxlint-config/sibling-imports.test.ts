import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, test } from "vite-plus/test";

import { consumerApp, findingsIn } from "./test/consumer-app.ts";
import type { Setup } from "./test/consumer-app.ts";

// Foundation's own lint config, which the app extends beyond the preset: its overrides find the
// directories of code from the working directory, here the app's `packages/`.
const restrictedImports = pathToFileURL(
  fileURLToPath(new URL("../../restricted-imports.ts", import.meta.url)),
).href;

const setup: Setup = {
  configFile: "oxlint.config.mts",
  config: [
    'import { defineConfig } from "oxlint";',
    "",
    `import { siblingImportOverrides } from ${JSON.stringify(restrictedImports)};`,
    "",
    "export default defineConfig({ overrides: siblingImportOverrides });",
    "",
  ].join("\n"),
  vitePlus: false,
};

function importing(specifier: string): string {
  return `import { value } from "${specifier}";\n\nexport const copy: number = value;\n`;
}

const target = "export const value = 1;\n";

function lint(files: Record<string, string>): string[] {
  return findingsIn(consumerApp(files, setup), setup, ["packages"]);
}

test("a sibling imported through the alias fails", () => {
  expect(
    lint({
      "packages/demo/src/a.ts": importing("#src/b.ts"),
      "packages/demo/src/b.ts": target,
    }),
  ).toEqual(["eslint(no-restricted-imports)"]);
});

test("a sibling imported as `./` passes", () => {
  expect(
    lint({
      "packages/demo/src/a.ts": importing("./b.ts"),
      "packages/demo/src/b.ts": target,
    }),
  ).toEqual([]);
});

test("a sibling in a nested directory fails through the alias, and a file one level up does not", () => {
  expect(
    lint({
      "packages/demo/src/hooks/c.ts": importing("#src/hooks/d.ts"),
      "packages/demo/src/hooks/d.ts": target,
    }),
  ).toEqual(["eslint(no-restricted-imports)"]);
  expect(
    lint({
      "packages/demo/src/hooks/c.ts": importing("#src/b.ts"),
      "packages/demo/src/b.ts": target,
    }),
  ).toEqual([]);
});

test("a test helper imported through the `#test/` alias fails from its own directory", () => {
  expect(
    lint({
      "packages/demo/test/fake.ts": importing("#test/other.ts"),
      "packages/demo/test/other.ts": target,
    }),
  ).toEqual(["eslint(no-restricted-imports)"]);
});

test("a Package's source imports no app-owned module as a value, and may import its types", () => {
  const value = 'import { track } from "@byarcadia-app/analytics";\n\nexport const copy = track;\n';
  const type =
    'import type { Analytics } from "@byarcadia-app/analytics";\n\nexport type Copy = Analytics;\n';
  expect(lint({ "packages/demo/src/hooks/a.ts": value })).toEqual([
    "eslint(no-restricted-imports)",
  ]);
  expect(lint({ "packages/demo/src/testing/a.ts": value })).toEqual([
    "eslint(no-restricted-imports)",
  ]);
  expect(lint({ "packages/demo/src/a.ts": type })).toEqual([]);
  expect(lint({ "packages/demo/test/a.ts": value })).toEqual([]);
});

test("a Package's source imports no vendor SDK value the app owns, and may import its types", () => {
  const purchases =
    'import Purchases from "react-native-purchases";\n\nexport const copy = Purchases;\n';
  const posthog = 'import PostHog from "posthog-react-native";\n\nexport const copy = PostHog;\n';
  const named =
    'import { PostHogPersistedProperty } from "posthog-react-native";\n\nexport const copy = PostHogPersistedProperty;\n';
  const type =
    'import type { PostHogPersistedProperty } from "posthog-react-native";\n\nexport type Copy = PostHogPersistedProperty;\n';
  expect(lint({ "packages/demo/src/a.ts": purchases })).toEqual(["eslint(no-restricted-imports)"]);
  expect(lint({ "packages/demo/src/a.ts": posthog })).toEqual(["eslint(no-restricted-imports)"]);
  expect(lint({ "packages/demo/src/a.ts": named })).toEqual(["eslint(no-restricted-imports)"]);
  expect(lint({ "packages/demo/src/a.ts": type })).toEqual([]);
});
