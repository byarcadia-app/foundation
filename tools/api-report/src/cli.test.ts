import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { commit, git, repository, write } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

/** A repository whose `origin/main` holds `@fixture/a` with its report, which the CLI wrote. */
function published(): string {
  const root = repository();
  write(
    root,
    "packages/a/package.json",
    JSON.stringify({ name: "@fixture/a", scripts: { build: "vp pack" } }),
  );
  write(
    root,
    "packages/a/dist/index.d.ts",
    "export declare const a: 1;\nexport declare const b: 2;\n",
  );
  run(root, "--update");
  git(root, "update-ref", "refs/remotes/origin/main", commit(root));
  return root;
}

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

test("`--update` writes the report of a build that dropped an export, and a changeset covers it", () => {
  const root = published();
  write(root, "packages/a/dist/index.d.ts", "export declare const a: 1;\n");
  write(root, ".changeset/drop-b.md", '---\n"@fixture/a": minor\n---\n\nDrop `b`.\n');

  expect(run(root, "--update")).toEqual({ status: 0, stderr: "" });
  expect(readFileSync(join(root, "packages/a/api-report/index.d.ts"), "utf8")).toBe(
    "export declare const a: 1;\n",
  );
});

test("a changed report without a changeset names the unit and the fix", () => {
  const root = published();
  write(root, "packages/a/dist/index.d.ts", "export declare const a: 1;\n");

  expect(run(root, "--update")).toEqual({
    status: 1,
    stderr: expect.stringMatching(/@fixture\/a.*origin\/main.*pnpm changeset/s),
  });
});

test("a moved peer without a changeset names the unit, its peers and the fix", () => {
  const root = published();
  write(
    root,
    "packages/a/package.json",
    JSON.stringify({
      name: "@fixture/a",
      scripts: { build: "vp pack" },
      peerDependencies: { oxlint: "1.89.0" },
    }),
  );

  expect(run(root)).toEqual({
    status: 1,
    stderr: expect.stringMatching(/@fixture\/a.*peerDependencies.*origin\/main.*pnpm changeset/s),
  });
});

test("the check fails when it cannot find `origin/main`", () => {
  const root = published();
  git(root, "update-ref", "-d", "refs/remotes/origin/main");

  expect(run(root)).toEqual({
    status: 1,
    stderr: expect.stringContaining("git fetch origin main"),
  });
});

test("an unknown argument fails with the usage", () => {
  const root = published();

  expect(run(root, "--updat")).toEqual({ status: 2, stderr: expect.stringContaining("Usage") });
});
