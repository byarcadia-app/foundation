import { spawnSync } from "node:child_process";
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

// The pnpm on PATH: the one `packageManager` pins, which Vite+ puts first for this test and CI
// installs. An older one ignores `include`, so every value reads `undefined`. It runs blind to the
// machine's global config and to the settings a parent pnpm hands its scripts.
function pnpm(root: string, args: string[]): string {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^p?npm_config_/i.test(name)),
  );
  const result = spawnSync("pnpm", args, {
    cwd: root,
    encoding: "utf8",
    env: { ...env, XDG_CONFIG_HOME: configHome },
  });
  if (result.error !== undefined) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`pnpm ${args.join(" ")} exited ${String(result.status)}:\n${result.stderr}`);
  }

  return result.stdout.trim();
}

test.each(policy)("`pnpm config get %s` prints %s", (setting, value) => {
  expect(pnpm(workspace(), ["config", "get", setting])).toBe(value);
});

function isPackedFile(value: unknown): value is { path: string } {
  return (
    typeof value === "object" && value !== null && "path" in value && typeof value.path === "string"
  );
}

function isPackList(value: unknown): value is { files: { path: string }[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "files" in value &&
    Array.isArray(value.files) &&
    value.files.every(isPackedFile)
  );
}

test("the tarball ships the file the `pnpm.config` field names", () => {
  const packed: unknown = JSON.parse(pnpm(toolDir, ["pack", "--dry-run", "--json"]));
  if (!isPackList(packed)) {
    throw new Error("pnpm pack printed no file list");
  }

  expect(packed.files.map(({ path }) => path)).toContain(configFile);
});
