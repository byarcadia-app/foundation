import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { catalogue, read, repository } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

test.each([[[]], [["widgets", "gadgets"]], [["--help"]]])(
  "%j prints the usage and writes nothing",
  (args) => {
    const root = repository();

    expect(run(root, ...args)).toEqual({ status: 2, stderr: "Usage: pnpm new-package <name>\n" });
    expect(read(root, ".ai/primitives.json")).toBe(catalogue);
  },
);

test("a name that is taken fails with the reason, and writes nothing", () => {
  const root = repository();

  expect(run(root, "dates")).toEqual({
    status: 1,
    stderr: "@byarcadia-app/dates is taken: packages/dates exists\n",
  });
  expect(existsSync(join(root, "packages/dates/README.md"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(catalogue);
});
