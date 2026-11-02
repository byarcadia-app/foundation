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

// The oxlint and tsgolint Vite+ ships, which Foundation lints with.
const vitePlusDir = installedDir("vite-plus", new URL(import.meta.url));
const vitePlusManifest = pathToFileURL(join(vitePlusDir, "package.json"));
const oxlintDir = installedDir("oxlint", vitePlusManifest);
const tsgolintDir = installedDir("oxlint-tsgolint", vitePlusManifest);

function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

// What a test's app writes into its `.oxlintrc.json`.
interface Oxlintrc {
  extends?: string[];
  plugins?: unknown;
  categories?: unknown;
}

const extendsPreset: Oxlintrc = {
  extends: ["./node_modules/@byarcadia-app/oxlint-config/preset.json"],
};

// How the app sets up lint: the config file it writes, that file's text, and whether oxlint runs
// under Vite+, which reads `lint` from `vite.config.ts`.
interface Setup {
  configFile: string;
  config: string;
  vitePlus: boolean;
}

function oxlintrcSetup(oxlintrc: Oxlintrc): Setup {
  return { configFile: ".oxlintrc.json", config: JSON.stringify(oxlintrc), vitePlus: false };
}

// A Consumer App that installs the Tool, oxlint and Vite+, linked into its `node_modules` as pnpm
// links them. Its `.oxlintrc.json` extends the preset by path and sets nothing else, unless a test
// passes another setup.
function consumerApp(
  sources: Record<string, string>,
  setup: Setup = oxlintrcSetup(extendsPreset),
): string {
  const root = mkdtempSync(join(tmpdir(), "byarcadia-oxlint-config-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  mkdirSync(join(root, "node_modules/@byarcadia-app"), { recursive: true });
  symlinkSync(toolDir, join(root, "node_modules/@byarcadia-app/oxlint-config"), "dir");
  symlinkSync(oxlintDir, join(root, "node_modules/oxlint"), "dir");
  symlinkSync(vitePlusDir, join(root, "node_modules/vite-plus"), "dir");
  write(root, setup.configFile, setup.config);
  write(
    root,
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: {
        strict: true,
        jsx: "react-jsx",
        module: "preserve",
        moduleResolution: "bundler",
        skipLibCheck: true,
        noEmit: true,
      },
      include: ["src", "*.ts", "*.mts"],
    }),
  );
  for (const [path, source] of Object.entries(sources)) {
    write(root, join("src", path), source);
  }

  return root;
}

// oxlint as the app runs it: under `VP_VERSION`, which Vite+ sets for this test too, oxlint loads
// `vite.config.ts` in place of the app's own config, so a run on its own drops it.
function oxlint(
  root: string,
  setup: Setup,
  flags: string[],
): { status: number | null; output: string } {
  const run = spawnSync(process.execPath, [join(oxlintDir, "bin", "oxlint"), ...flags], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      VP_VERSION: setup.vitePlus ? process.env.VP_VERSION : undefined,
      OXLINT_TSGOLINT_PATH: join(tsgolintDir, "bin", "tsgolint.js"),
    },
  });
  if (run.error !== undefined) {
    throw run.error;
  }

  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

interface Diagnostic {
  code?: string;
  filename: string;
  message: string;
  severity: string;
}

function isDiagnostic(value: unknown): value is Diagnostic {
  return (
    typeof value === "object" &&
    value !== null &&
    "filename" in value &&
    typeof value.filename === "string" &&
    "message" in value &&
    typeof value.message === "string" &&
    "severity" in value &&
    typeof value.severity === "string" &&
    (!("code" in value) || typeof value.code === "string")
  );
}

function isReport(value: unknown): value is { diagnostics: Diagnostic[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "diagnostics" in value &&
    Array.isArray(value.diagnostics) &&
    value.diagnostics.every(isDiagnostic)
  );
}

// What oxlint reports for the app, each finding by its rule, such as `eslint(no-debugger)`, or by
// its message when no rule reports it. Every finding the preset turns on is an error.
function findings(
  sources: Record<string, string>,
  flags: string[] = [],
  setup: Setup = oxlintrcSetup(extendsPreset),
): string[] {
  return findingsIn(consumerApp(sources, setup), setup, [...flags, "src"]);
}

function findingsIn(root: string, setup: Setup, flags: string[]): string[] {
  const { output } = oxlint(root, setup, ["--format", "json", ...flags]);
  // A config oxlint refuses, such as one naming a rule it lacks, prints text in place of JSON.
  const report: unknown = output.startsWith("{") ? JSON.parse(output) : undefined;
  if (!isReport(report)) {
    throw new Error(`oxlint printed no report:\n${output}`);
  }

  return report.diagnostics.map(({ code, message, severity, filename }) => {
    if (severity !== "error") {
      throw new Error(`oxlint reported a ${severity}, not an error, in ${filename}: ${message}`);
    }

    return code ?? message;
  });
}

function hasRules(value: unknown): value is { rules: object } {
  return (
    typeof value === "object" &&
    value !== null &&
    "rules" in value &&
    typeof value.rules === "object" &&
    value.rules !== null
  );
}

interface Preset {
  plugins: unknown;
  categories: unknown;
  rules: object;
}

function isPreset(value: unknown): value is Preset {
  return hasRules(value) && "plugins" in value && "categories" in value;
}

function readPreset(): Preset {
  const preset: unknown = JSON.parse(readFileSync(join(toolDir, "preset.json"), "utf8"));
  if (!isPreset(preset)) {
    throw new Error("preset.json has no plugins, categories and rules");
  }

  return preset;
}

function byName(a: string, b: string): number {
  return a.localeCompare(b);
}

// Each rule's level, such as `deny`, as oxlint resolves the app's `.oxlintrc.json`.
function resolvedRules(oxlintrc: Oxlintrc): Map<string, unknown> {
  const setup = oxlintrcSetup(oxlintrc);
  const { status, output } = oxlint(consumerApp({}, setup), setup, ["--print-config"]);
  const config: unknown = status === 0 && output.startsWith("{") ? JSON.parse(output) : undefined;
  if (!hasRules(config)) {
    throw new Error(`oxlint --print-config exited ${String(status)}:\n${output}`);
  }

  return new Map(Object.entries(config.rules));
}

test("a `correctness` rule fails", () => {
  const index = "export function stop(): void {\n  debugger;\n}\n";

  expect(findings({ "index.ts": index })).toEqual(["eslint(no-debugger)"]);
});

test("a `suspicious` rule fails, which oxlint leaves off by default", () => {
  const index = 'export const greeting = "Hello, " + "world";\n';

  expect(findings({ "index.ts": index })).toEqual(["eslint(no-useless-concat)"]);
});

test("an explicit `any` fails, which no category turns on", () => {
  const index = "export function echo(value: any): string {\n  return String(value);\n}\n";

  expect(findings({ "index.ts": index })).toEqual(["typescript(no-explicit-any)"]);
});

test("a type-aware rule fails under `--type-aware`, and only there", () => {
  const index = [
    'type Mode = "light" | "dark";',
    "",
    "export function label(mode: Mode): string {",
    "  switch (mode) {",
    '    case "light":',
    '      return "Light";',
    "  }",
    '  return "Unknown";',
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([
    "typescript(switch-exhaustiveness-check)",
  ]);
  expect(findings({ "index.ts": index })).toEqual([]);
});

// A component that runs `body` before it renders `<Text>`.
function component(body: string[]): string {
  return [
    'import { useEffect, useState } from "react";',
    'import { Text } from "react-native";',
    "",
    "export function Greeting({ name }: { name: string }) {",
    ...body.map((line) => `  ${line}`),
    "",
    "  return <Text>{name}</Text>;",
    "}",
    "",
  ].join("\n");
}

test("a React Compiler check fails: state set in an effect", () => {
  const greeting = component([
    "const [seen, setSeen] = useState(false);",
    "useEffect(() => {",
    "  setSeen(true);",
    "}, []);",
    "console.log(seen);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual(["react(set-state-in-effect)"]);
});

test("state an effect derives from props fails, as the React Compiler reports it", () => {
  const greeting = component([
    'const [text, setText] = useState("");',
    "useEffect(() => {",
    "  setText(`Hello, ${name}`);",
    "}, [name]);",
    "console.log(text);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual([
    "react(no-deriving-state-in-effects)",
    "react(set-state-in-effect)",
  ]);
});

test("a React rule disabled inside a component fails, as the React Compiler reports it", () => {
  const greeting = component([
    "const [count] = useState(0);",
    "useEffect(() => {",
    "  console.log(count);",
    "  // oxlint-disable-next-line react/exhaustive-deps",
    "}, []);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual(["react(rule-suppression)"]);
});

test("a disable directive that disables nothing fails", () => {
  const index = "// oxlint-disable-next-line no-debugger\nexport const answer = 42;\n";

  expect(findings({ "index.ts": index })).toEqual([
    "Unused oxlint-disable directive (no problems were reported).",
  ]);
});

test("an unused parameter named with `_` passes", () => {
  const index =
    "export function handle(value: number, _event: string): number {\n  return value;\n}\n";

  expect(findings({ "index.ts": index })).toEqual([]);
});

test("a copy sorted in place passes, since Hermes lacks `toSorted`", () => {
  const index = "export const sorted = [3, 1, 2].slice().sort((a, b) => a - b);\n";

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([]);
});

test("a type assertion passes: the cast policy is anti-slop's, beside the preset", () => {
  const index = [
    'type Mode = "light" | "dark";',
    "",
    "export function mode(stored: string): Mode {",
    "  return stored as Mode;",
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([]);
});

test("oxlint knows each rule the preset lists, and each sets a level its category does not", () => {
  const { plugins, categories, rules } = readPreset();
  const fromPreset = resolvedRules(extendsPreset);
  const fromCategories = resolvedRules({ plugins, categories });
  const changed = [...new Set([...fromPreset.keys(), ...fromCategories.keys()])]
    .filter((rule) => (fromPreset.get(rule) ?? "allow") !== (fromCategories.get(rule) ?? "allow"))
    // A config names the plugin `jsx-a11y`, and `--print-config` prints it as `jsx_a11y`.
    .map((rule) => rule.replace(/^jsx_a11y\//, "jsx-a11y/"));

  expect(changed.toSorted(byName)).toEqual(Object.keys(rules).toSorted(byName));
});

test("the app's JS plugins, its ignores and when type-aware rules run stay the app's to set", () => {
  const preset = readPreset();

  expect(preset).not.toHaveProperty("jsPlugins");
  expect(preset).not.toHaveProperty("ignorePatterns");
  expect(preset).not.toHaveProperty(["options", "typeAware"]);
  expect(preset).not.toHaveProperty(["options", "typeCheck"]);
});

// The README's setups in TypeScript: each config imports the typed entry and extends it.
const typedSetups: Setup[] = [
  {
    configFile: "oxlint.config.mts",
    config: [
      'import oxlintConfig from "@byarcadia-app/oxlint-config";',
      'import { defineConfig } from "oxlint";',
      "",
      "export default defineConfig({ extends: [oxlintConfig] });",
      "",
    ].join("\n"),
    vitePlus: false,
  },
  {
    configFile: "vite.config.ts",
    config: [
      'import oxlintConfig from "@byarcadia-app/oxlint-config";',
      'import { defineConfig } from "vite-plus";',
      "",
      "export default defineConfig({ lint: { extends: [oxlintConfig] } });",
      "",
    ].join("\n"),
    vitePlus: true,
  },
];

test.each(typedSetups)(
  "an app that extends the typed entry in `$configFile` lints by the preset",
  (setup) => {
    const index = [
      "export function greet(name: any): string {",
      "  debugger;",
      '  return "Hello, " + "world, " + String(name);',
      "}",
      "",
    ].join("\n");

    expect(findings({ "index.ts": index }, [], setup).toSorted(byName)).toEqual([
      "eslint(no-debugger)",
      "eslint(no-useless-concat)",
      "typescript(no-explicit-any)",
    ]);
  },
);

// `--type-check` runs TypeScript over the files it lints, as Foundation's lint replaces `tsc`.
test.each(typedSetups)(
  "`$configFile` takes the typed entry with no cast, and type-checks",
  (setup) => {
    const root = consumerApp({}, setup);

    expect(findingsIn(root, setup, ["--type-aware", "--type-check", setup.configFile])).toEqual([]);
  },
);
