import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, onTestFinished, test } from "vite-plus/test";

const toolDir = fileURLToPath(new URL(".", import.meta.url));

// pnpm links each package from its store; its own dependencies resolve from the real path.
function installedDir(specifier: string, base: URL): string {
  const manifest = findPackageJSON(specifier, base);
  if (manifest === undefined) {
    throw new Error(`${specifier} is not installed where ${base.href} resolves it`);
  }

  return dirname(realpathSync(manifest));
}

// The oxfmt Vite+ ships, which Foundation formats with.
const vitePlus = pathToFileURL(
  join(installedDir("vite-plus", new URL(import.meta.url)), "package.json"),
);
const oxfmtDir = installedDir("oxfmt", vitePlus);

function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

// The README's setup: the app spreads the preset, then sets its own keys.
const spreadsPreset = [
  'import preset from "@byarcadia-app/oxfmt-config" with { type: "json" };',
  'import { defineConfig } from "oxfmt";',
  "",
  "export default defineConfig({",
  "  ...preset,",
  '  ignorePatterns: ["dist"],',
  "});",
  "",
].join("\n");

// A Consumer App that installs the Tool and oxfmt, linked into its `node_modules` as pnpm links
// them. Its `package.json` sets no `type`, as an Expo app's does not, so its config is
// `oxfmt.config.mts`. That config spreads the preset, unless a test passes another.
function consumerApp(sources: Record<string, string>, config: string = spreadsPreset): string {
  const root = mkdtempSync(join(tmpdir(), "byarcadia-oxfmt-config-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  mkdirSync(join(root, "node_modules/@byarcadia-app"), { recursive: true });
  symlinkSync(toolDir, join(root, "node_modules/@byarcadia-app/oxfmt-config"), "dir");
  symlinkSync(oxfmtDir, join(root, "node_modules/oxfmt"), "dir");
  write(root, "package.json", JSON.stringify({ name: "consumer-app", private: true }));
  write(root, "oxfmt.config.mts", config);
  for (const [path, source] of Object.entries(sources)) {
    write(root, join("src", path), source);
  }

  return root;
}

// A Node script run in the app, such as oxfmt's or tsc's bin; it throws on a non-zero exit. Under
// `VP_VERSION`, which Vite+ sets for this test, oxfmt reads `fmt` from `vite.config.ts` in place of
// the app's `oxfmt.config.mts`, so the run drops it.
function runScript(root: string, script: string, args: string[]): string {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, VP_VERSION: undefined },
  });
  if (result.error !== undefined) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${script} exited ${String(result.status)}:\n${result.stdout}${result.stderr}`);
  }

  return `${result.stdout}${result.stderr}`;
}

// The source as oxfmt writes it back into the app.
function format(path: string, source: string, config?: string): string {
  const root = consumerApp({ [path]: source }, config);
  runScript(root, join(oxfmtDir, "bin", "oxfmt"), ["src"]);

  return readFileSync(join(root, "src", path), "utf8");
}

// A JSX element too long for one line.
const greeting = [
  'import { Text } from "react-native";',
  "",
  "export function Greeting({ name }: { name: string }) {",
  "  return (",
  '    <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: 24 }} testID="greeting-title">',
  "      Hello, {name}",
  "    </Text>",
  "  );",
  "}",
  "",
].join("\n");

// One import from each of oxfmt's default groups, out of order.
const imports = [
  'import { helper } from "./helper.ts";',
  'import { z } from "zod";',
  'import { parse } from "../parse.ts";',
  'import { readFile } from "node:fs/promises";',
  'import { format } from "#src/format.ts";',
  'import { Alert } from "react-native";',
  "",
  "export { Alert, format, helper, parse, readFile, z };",
  "",
].join("\n");

test("a multi-line JSX element keeps its `>` on the last line", () => {
  expect(format("greeting.tsx", greeting)).toBe(
    [
      'import { Text } from "react-native";',
      "",
      "export function Greeting({ name }: { name: string }) {",
      "  return (",
      "    <Text",
      '      accessibilityRole="header"',
      "      numberOfLines={1}",
      "      style={{ fontSize: 24 }}",
      '      testID="greeting-title">',
      "      Hello, {name}",
      "    </Text>",
      "  );",
      "}",
      "",
    ].join("\n"),
  );
});

test("unsorted imports come out sorted in oxfmt's default groups", () => {
  expect(format("index.ts", imports)).toBe(
    [
      'import { readFile } from "node:fs/promises";',
      "",
      'import { Alert } from "react-native";',
      'import { z } from "zod";',
      "",
      'import { format } from "#src/format.ts";',
      "",
      'import { parse } from "../parse.ts";',
      'import { helper } from "./helper.ts";',
      "",
      "export { Alert, format, helper, parse, readFile, z };",
      "",
    ].join("\n"),
  );
});

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPreset(): object {
  const preset: unknown = JSON.parse(readFileSync(join(toolDir, "preset.json"), "utf8"));
  if (!isObject(preset)) {
    throw new Error("preset.json holds no object");
  }

  return preset;
}

// Both fixtures as oxfmt writes them back under `config`, or under the app's spread of the preset.
function formatFixtures(config?: string): string[] {
  return [format("greeting.tsx", greeting, config), format("index.ts", imports, config)];
}

test.each(Object.keys(readPreset()))("without `%s`, the fixtures format differently", (key) => {
  const withoutKey = Object.fromEntries(
    Object.entries(readPreset()).filter(([name]) => name !== key),
  );

  expect(formatFixtures(`export default ${JSON.stringify(withoutKey)};\n`)).not.toEqual(
    formatFixtures(),
  );
});

test("the app's ignores, Tailwind class sorting and overrides stay the app's to set", () => {
  const preset = readPreset();

  expect(preset).not.toHaveProperty("ignorePatterns");
  expect(preset).not.toHaveProperty("sortTailwindcss");
  expect(preset).not.toHaveProperty("overrides");
});

test("the app's config imports the preset with no cast, and type-checks", () => {
  const root = consumerApp({});
  // The module options of `expo/tsconfig.base`, and the strictness of `@byarcadia-app/tsconfig`.
  write(
    root,
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: {
        module: "preserve",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        skipLibCheck: true,
        noEmit: true,
        strict: true,
        verbatimModuleSyntax: true,
      },
      include: ["oxfmt.config.mts"],
    }),
  );
  const tsc = join(installedDir("typescript", new URL(import.meta.url)), "bin", "tsc");

  expect(runScript(root, tsc, ["-p", root, "--pretty", "false"])).toBe("");
});
