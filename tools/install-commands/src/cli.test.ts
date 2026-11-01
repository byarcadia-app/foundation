import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { repository, setup, write } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

test("a `pnpm add` of an Expo SDK module fails, naming the line, the module and the fix", () => {
  const root = repository();
  write(root, "packages/a/README.md", setup("pnpm add @fixture/a expo-localization"));

  expect(run(root)).toEqual({
    status: 1,
    stderr:
      "packages/a/README.md:6: installs expo-localization with `pnpm add`. Install an Expo SDK module with `pnpm expo install`, so its version follows the app's Expo SDK.\n",
  });
});

test("docs that install every Expo SDK module with `pnpm expo install` pass", () => {
  const root = repository();
  write(
    root,
    "packages/a/README.md",
    setup("pnpm add @fixture/a", "pnpm expo install expo-haptics"),
  );

  expect(run(root)).toEqual({ status: 0, stderr: "" });
});

test("an argument prints the usage", () => {
  expect(run(repository(), "--fix")).toEqual({
    status: 2,
    stderr: "Usage: pnpm install-commands\n",
  });
});
