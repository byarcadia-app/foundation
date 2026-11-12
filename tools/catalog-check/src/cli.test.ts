import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { repository, writeManifest } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

test("a breach of the policy exits 1 and prints the problem", () => {
  const root = repository();
  writeManifest(root, "packages/b/package.json", {
    name: "@fixture/b",
    devDependencies: { zod: "4.6.7" },
  });

  expect(run(root)).toEqual({
    status: 1,
    stderr:
      "@fixture/b: zod@4.6.7 is in the catalog of pnpm-workspace.yaml. List it as `catalog:`.\n",
  });
});

test("a repository that follows the policy exits 0", () => {
  expect(run(repository())).toEqual({ status: 0, stderr: "" });
});

test("an argument prints the usage", () => {
  expect(run(repository(), "--fix")).toEqual({
    status: 2,
    stderr: "Usage: pnpm catalog-check\n",
  });
});
