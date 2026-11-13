import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { OxlintConfig } from "vite-plus/lint";
import { expect, onTestFinished, test } from "vite-plus/test";

// oxlint-disable-next-line import/no-relative-parent-imports -- Foundation's root config, which no `imports` alias reaches.
import foundation from "../../vite.config.ts";
import plugin from "./src/index.ts";

// A rule is worth only as much as the config that keeps it on: Foundation's own lint block is held
// to every rule the plugin registers.

const lint: OxlintConfig = foundation.lint ?? {};
const prefix = "anti-slop/";
const pluginEntry = "./tools/anti-slop/src/index.ts";

function isAntiSlop(name: string): boolean {
  return name.startsWith(prefix);
}

const antiSlopRules = Object.fromEntries(
  Object.entries(lint.rules ?? {}).filter(([name]) => isAntiSlop(name)),
);

test("Foundation runs every rule the plugin registers at `error`, and no rule it lacks", () => {
  const levels = Object.fromEntries(
    Object.entries(antiSlopRules).map(([name, entry]) => [
      name.slice(prefix.length),
      Array.isArray(entry) ? entry[0] : entry,
    ]),
  );

  expect(levels).toEqual(
    Object.fromEntries(Object.keys(plugin.rules).map((name) => [name, "error"])),
  );
});

test("no override but the vendored upstream one sets an anti-slop rule", () => {
  const scopes = (lint.overrides ?? [])
    .filter(({ rules = {} }) => Object.keys(rules).some(isAntiSlop))
    .map(({ files }) => files);

  expect(scopes).toEqual([["tools/anti-slop/upstream/**"]]);
});

test("Foundation loads the plugin from its source", () => {
  expect(lint.jsPlugins).toContain(pluginEntry);
});

const foundationRoot = new URL("../../", import.meta.url);

function oxlintBin(): string {
  const manifest = findPackageJSON("oxlint", import.meta.url);
  if (manifest === undefined) {
    throw new Error("oxlint is not installed where anti-slop resolves it");
  }

  // pnpm links each package from its store; the bin sits beside the real manifest.
  return join(dirname(realpathSync(manifest)), "bin", "oxlint");
}

test("oxlint loads the plugin with Foundation's anti-slop rules and reports a violation as an error", () => {
  const root = mkdtempSync(join(tmpdir(), "byarcadia-anti-slop-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const config = {
    jsPlugins: [fileURLToPath(new URL(pluginEntry, foundationRoot))],
    rules: antiSlopRules,
  };
  writeFileSync(join(root, ".oxlintrc.json"), JSON.stringify(config));
  writeFileSync(
    join(root, "label.ts"),
    "export const label = done ? 'Done' : started ? 'Started' : queued ? 'Queued' : 'Open';\n",
  );

  // Under `VP_VERSION`, which Vite+ sets for this test too, oxlint would read a `vite.config.ts` in
  // place of the directory's own config.
  const run = spawnSync(process.execPath, [oxlintBin(), "--format", "unix"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, VP_VERSION: undefined },
  });
  if (run.error !== undefined) {
    throw run.error;
  }
  const output = `${run.stdout}${run.stderr}`;
  // Each finding of the `unix` format ends in `[<severity>/<plugin>(<rule>)]`.
  const findings = [...output.matchAll(/ \[(\w+\/[^\]]+)\]$/gm)].map(([, finding]) => finding);

  expect(findings, output).toEqual(["Error/anti-slop(max-ternary-depth)"]);
});
