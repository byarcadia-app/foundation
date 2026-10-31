import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { primitives, repository, write } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

const skill = "packages/a/skills/fixture-a/SKILL.md";

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

/** `@fixture/a`, whose skill repeats its README's Errors section, as the README says it. */
function repositoryWith(errors: string): string {
  const root = repository();
  primitives(root, "packages/a/README.md#errors");
  write(root, "packages/a/README.md", `# @fixture/a\n\n## Errors\n\n${errors}\n`);
  write(root, skill, "# Skill\n\n<!-- README.md#errors -->\n<!-- /README.md#errors -->\n");
  return root;
}

test("a stale part fails the check, naming the file and the fix, until `--update` writes it", () => {
  const root = repositoryWith("Text.");

  const before = run(root);
  const update = run(root, "--update");

  expect(before).toEqual({
    status: 1,
    stderr: expect.stringMatching(/fixture-a\/SKILL\.md.*README\.md#errors.*--update/s),
  });
  expect(update).toEqual({ status: 0, stderr: "" });
  expect(run(root)).toEqual({ status: 0, stderr: "" });
});

test("a part `--update` cannot write fails it too, naming the Primitive catalogue", () => {
  const root = repositoryWith("Text.");
  primitives(root, "packages/a/README.md");

  expect(run(root, "--update")).toEqual({
    status: 1,
    stderr: expect.stringMatching(/fixture-a\/SKILL\.md.*README\.md#errors.*primitives\.json/s),
  });
});

test("an unknown argument prints the usage", () => {
  expect(run(repository(), "--fix")).toEqual({
    status: 2,
    stderr: "Usage: pnpm skill-sections [--update]\n",
  });
});
