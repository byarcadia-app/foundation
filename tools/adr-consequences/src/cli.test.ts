import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { adr, FIRST_BULLET, repository, write } from "#test/fixture.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

test("a bullet about two Packages, and a shared bullet that opens a sentence with one, fail with the fix", () => {
  const root = repository("a", "b", "c");
  write(
    root,
    "docs/adr/0001-a-decision.md",
    adr(
      "`a` takes the module whole. `b` takes it too. `c` takes it as well.",
      "Errors reach the app through `onError`. `a` takes `onAsked`.",
    ),
  );

  expect(run(root)).toEqual({
    status: 1,
    stderr: [
      `docs/adr/0001-a-decision.md:${FIRST_BULLET}: the Consequences bullet about \`a\` opens a sentence with \`b\` and \`c\` too. Give each Package a bullet of its own that opens with its name.`,
      `docs/adr/0001-a-decision.md:${FIRST_BULLET + 1}: a shared Consequences bullet opens a sentence with \`a\`. Move each such sentence to the bullet about its Package.`,
      "",
    ].join("\n"),
  });
});

test("one Package per bullet, and a shared bullet that only mentions them, pass", () => {
  const root = repository("a", "b");
  write(
    root,
    "docs/adr/0001-a-decision.md",
    adr(
      "`a` takes the module whole.",
      "`b` takes the module whole.",
      "A Package never imports `a`.",
    ),
  );

  expect(run(root)).toEqual({ status: 0, stderr: "" });
});

test("an argument prints the usage", () => {
  expect(run(repository(), "--fix")).toEqual({
    status: 2,
    stderr: "Usage: pnpm adr-consequences\n",
  });
});
