import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, expect, onTestFinished, test } from "vite-plus/test";

const toolDir = fileURLToPath(new URL(".", import.meta.url));

function hasPnpmConfig(value: unknown): value is { pnpm: { config: string } } {
  return (
    typeof value === "object" &&
    value !== null &&
    "pnpm" in value &&
    typeof value.pnpm === "object" &&
    value.pnpm !== null &&
    "config" in value.pnpm &&
    typeof value.pnpm.config === "string"
  );
}

// The file the `pnpm.config` field names, as a path inside the Tool, such as `config.yaml`.
const tool: unknown = JSON.parse(readFileSync(join(toolDir, "package.json"), "utf8"));
if (!hasPnpmConfig(tool)) {
  throw new Error("the Tool's package.json names no `pnpm.config` file");
}
const configFile = normalize(tool.pnpm.config);

// An empty config home for every pnpm run, in place of the machine's global config.
const configHome = mkdtempSync(join(tmpdir(), "byarcadia-pnpm-config-home-"));
afterAll(() => {
  rmSync(configHome, { recursive: true, force: true });
});

// What the policy sets, as `pnpm config get` prints each value.
const policy: [setting: string, value: string][] = [
  ["minimumReleaseAge", "10080"],
  ["minimumReleaseAgeStrict", "true"],
  ["blockExoticSubdeps", "true"],
  ["trustPolicy", "no-downgrade"],
  ["strictDepBuilds", "true"],
];

// A Consumer App's workspace that delegates the five settings to the Tool's file, linked where pnpm
// installs a config dependency. pnpm refuses a setting the file defines beyond them, so each test
// also holds the file to the five.
function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), "byarcadia-pnpm-config-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const installed = "node_modules/.pnpm-config/@byarcadia-app/pnpm-config";
  mkdirSync(join(root, installed, ".."), { recursive: true });
  symlinkSync(toolDir, join(root, installed), "dir");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "consumer-app", private: true }),
  );
  // A config dependency comes only from the registry, so the workspace includes the file by path.
  const included = `./${join(installed, configFile)}`;
  const delegated = policy.map(([setting]) => setting).join(", ");
  writeFileSync(join(root, "pnpm-workspace.yaml"), `include:\n  ${included}: [${delegated}]\n`);

  return root;
}

// Runs a command to its end and returns what it printed; a run that fails or exits non-zero throws.
function run(command: string, args: string[], options: Omit<SpawnSyncOptions, "encoding">): string {
  const result = spawnSync(command, args, { ...options, encoding: "utf8" });
  if (result.error !== undefined) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} exited ${String(result.status)}:\n${result.stderr}`,
    );
  }

  return result.stdout.trim();
}

// The pnpm on PATH: the one `packageManager` pins, which Vite+ puts first for this test and CI
// installs. An older one ignores `include`, so every value reads `undefined`. It runs blind to the
// machine's global config and to the settings a parent pnpm hands its scripts.
function pnpm(root: string, args: string[]): string {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^p?npm_config_/i.test(name)),
  );

  return run("pnpm", args, { cwd: root, env: { ...env, XDG_CONFIG_HOME: configHome } });
}

test.each(policy)("`pnpm config get %s` prints %s", (setting, value) => {
  expect(pnpm(workspace(), ["config", "get", setting])).toBe(value);
});

function isPackedFile(value: unknown): value is { path: string } {
  return (
    typeof value === "object" && value !== null && "path" in value && typeof value.path === "string"
  );
}

interface PackReport {
  filename: string;
  files: { path: string }[];
}

function isPackReport(value: unknown): value is PackReport {
  return (
    typeof value === "object" &&
    value !== null &&
    "filename" in value &&
    typeof value.filename === "string" &&
    "files" in value &&
    Array.isArray(value.files) &&
    value.files.every(isPackedFile)
  );
}

// Packs the Tool's tarball into a temporary directory and returns what `pnpm pack --json` reports.
function pack(): PackReport {
  const destination = mkdtempSync(join(tmpdir(), "byarcadia-pnpm-config-pack-"));
  onTestFinished(() => {
    rmSync(destination, { recursive: true, force: true });
  });

  const report: unknown = JSON.parse(
    pnpm(toolDir, ["pack", "--json", "--pack-destination", destination]),
  );
  if (!isPackReport(report)) {
    throw new Error("pnpm pack printed no tarball and file list");
  }

  return report;
}

test("the tarball ships the file the `pnpm.config` field names", () => {
  expect(pack().files.map(({ path }) => path)).toContain(configFile);
});

// pnpm reads the field from the installed `package.json` and refuses a config dependency without it.
test("the tarball's package.json keeps the `pnpm.config` field", () => {
  const manifest: unknown = JSON.parse(
    run("tar", ["-xzOf", pack().filename, "package/package.json"], {}),
  );

  expect(hasPnpmConfig(manifest) ? normalize(manifest.pnpm.config) : undefined).toBe(configFile);
});
