import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { directory, git, repository } from "#test/fixture.ts";

import { cleanEnv } from "./process.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

const usage = "Usage: pnpm new-app <path> [--name <display name>] [--bundle-id <id>]\n";

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    env: cleanEnv(root),
    encoding: "utf8",
  });
  return { status, stderr };
}

test.each([[[]], [["a", "b"]], [["--help"]], [["a", "--name"]]])("%j prints the usage", (args) => {
  expect(run(repository(), ...args)).toEqual({ status: 2, stderr: usage });
});

test("a refusal fails with its reason, and writes nothing", () => {
  const app = join(directory(), "My-App");

  expect(run(repository(), app)).toEqual({
    status: 1,
    stderr: expect.stringContaining('new-app: "My-App" is no app name'),
  });
  expect(existsSync(app)).toBe(false);
});

test("a last release with no Starter says so, and writes nothing", () => {
  const root = repository();
  git(root, ["rm", "-r", "--quiet", "starter"]);
  git(root, ["commit", "--quiet", "--message", "no starter"], "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = join(directory(), "daylight-arc");

  expect(run(root, app)).toEqual({
    status: 1,
    stderr: expect.stringContaining("holds no starter/. Nothing is written"),
  });
  expect(existsSync(app)).toBe(false);
});

/** A clone, and an origin that released since it was made. */
function behind(): string {
  const origin = repository();
  const clone = join(directory(), "clone");
  git(origin, ["clone", "--quiet", origin, clone]);
  git(origin, ["rm", "-r", "--quiet", "starter"]);
  git(origin, ["commit", "--quiet", "--message", "no starter"], "2026-02-01T00:00:00Z");
  git(origin, ["tag", "@byarcadia-app/ui@0.25.0"]);
  return clone;
}

test("brings the release tags of origin before it picks the last one", () => {
  expect(run(behind(), join(directory(), "daylight-arc")).stderr).toContain(
    "@byarcadia-app/ui@0.25.0",
  );
});

test("fetches nothing for a name it refuses", () => {
  const clone = behind();

  expect(run(clone, join(directory(), "My-App")).status).toBe(1);
  expect(git(clone, ["tag"])).toBe("@byarcadia-app/ui@0.24.0\n");
});
