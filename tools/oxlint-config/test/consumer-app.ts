import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { OxlintConfig } from "vite-plus/lint";
import { onTestFinished } from "vite-plus/test";

const toolDir = fileURLToPath(new URL("..", import.meta.url));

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

// oxlint prints its version; tsgolint prints none, so its version comes from the store directory
// pnpm names after it.
function oxlintVersion(): string {
  const run = spawnSync(process.execPath, [join(oxlintDir, "bin", "oxlint"), "--version"], {
    encoding: "utf8",
  });
  const version = /^Version: (\S+)/m.exec(run.stdout)?.[1];
  if (version === undefined) {
    throw new Error(`oxlint --version printed no version:\n${run.stdout}${run.stderr}`);
  }

  return version;
}

function tsgolintVersion(): string {
  const version = /oxlint-tsgolint@(\d+\.\d+\.\d+)/.exec(tsgolintDir)?.[1];
  if (version === undefined) {
    throw new Error(`${tsgolintDir} is not a pnpm store directory named after its version`);
  }

  return version;
}

/** The versions of the oxlint and `oxlint-tsgolint` the tests lint with. */
export const lintVersions = { oxlint: oxlintVersion(), tsgolint: tsgolintVersion() };

function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/**
 * How the app sets up lint: the config file it writes, that file's text, and whether oxlint runs
 * under Vite+, which reads `lint` from `vite.config.ts`.
 */
export type Setup = {
  configFile: string;
  config: string;
  vitePlus: boolean;
};

/** An `oxlint.config.mts` that extends the preset, the first setup of the README. */
export const oxlintConfigMts: Setup = {
  configFile: "oxlint.config.mts",
  config: [
    'import oxlintConfig from "@byarcadia-app/oxlint-config";',
    'import { defineConfig } from "oxlint";',
    "",
    "export default defineConfig({ extends: [oxlintConfig] });",
    "",
  ].join("\n"),
  vitePlus: false,
};

/** A `vite.config.ts` that extends the preset in `lint`, the README's Vite+ setup. */
export const viteConfig: Setup = {
  configFile: "vite.config.ts",
  config: [
    'import oxlintConfig from "@byarcadia-app/oxlint-config";',
    'import { defineConfig } from "vite-plus";',
    "",
    "export default defineConfig({ lint: { extends: [oxlintConfig] } });",
    "",
  ].join("\n"),
  vitePlus: true,
};

/** The app's `oxlint.config.mts` that sets what `config` holds and extends nothing. */
export function withoutPreset(config: {
  plugins: OxlintConfig["plugins"];
  categories: OxlintConfig["categories"];
}): Setup {
  return {
    configFile: "oxlint.config.mts",
    config: [
      'import { defineConfig } from "oxlint";',
      "",
      `export default defineConfig(${JSON.stringify(config)});`,
      "",
    ].join("\n"),
    vitePlus: false,
  };
}

// A Consumer App that installs the Tool, oxlint and Vite+, linked into its `node_modules` as pnpm
// links them. Its config extends the preset and sets nothing else, unless a test passes a setup.
export function consumerApp(
  sources: Record<string, string>,
  setup: Setup = oxlintConfigMts,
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
      include: ["src", "packages", "*.ts", "*.mts"],
    }),
  );
  for (const [path, source] of Object.entries(sources)) {
    write(root, path, source);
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

/** One finding of oxlint's JSON report; `help` holds the message a config gives a ban. */
export type Diagnostic = {
  code?: string;
  filename: string;
  message: string;
  help?: string;
  severity: string;
};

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
    (!("code" in value) || typeof value.code === "string") &&
    (!("help" in value) || typeof value.help === "string")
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

/** What oxlint reports for the app. Every finding the preset turns on is an error. */
export function diagnosticsIn(root: string, setup: Setup, flags: string[]): Diagnostic[] {
  const { output } = oxlint(root, setup, ["--format", "json", ...flags]);
  // A config oxlint refuses, such as one naming a rule it lacks, prints text in place of JSON.
  const report: unknown = output.startsWith("{") ? JSON.parse(output) : undefined;
  if (!isReport(report)) {
    throw new Error(`oxlint printed no report:\n${output}`);
  }

  for (const { message, severity, filename } of report.diagnostics) {
    if (severity !== "error") {
      throw new Error(`oxlint reported a ${severity}, not an error, in ${filename}: ${message}`);
    }
  }

  return report.diagnostics;
}

/**
 * What oxlint reports for the app, each finding by its rule, such as `eslint(no-debugger)`, or by
 * its message when no rule reports it.
 */
export function findingsIn(root: string, setup: Setup, flags: string[]): string[] {
  return diagnosticsIn(root, setup, flags).map(({ code, message }) => code ?? message);
}

/** What oxlint reports for the `sources` written under `src/`. */
export function findings(
  sources: Record<string, string>,
  flags: string[] = [],
  setup: Setup = oxlintConfigMts,
): string[] {
  const files = Object.fromEntries(
    Object.entries(sources).map(([path, source]) => [join("src", path), source]),
  );

  return findingsIn(consumerApp(files, setup), setup, [...flags, "src"]);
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

/** Each rule's level, such as `deny`, as oxlint resolves the app's config. */
export function resolvedRules(setup: Setup): Map<string, unknown> {
  const { status, output } = oxlint(consumerApp({}, setup), setup, ["--print-config"]);
  const config: unknown = status === 0 && output.startsWith("{") ? JSON.parse(output) : undefined;
  if (!hasRules(config)) {
    throw new Error(`oxlint --print-config exited ${String(status)}:\n${output}`);
  }

  return new Map(Object.entries(config.rules));
}

export { toolDir };
