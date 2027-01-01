import { spawnSync } from "node:child_process";
import { chmodSync, existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { directory, git, repository, starterRepository, write } from "#test/fixture.ts";

import { cleanEnv } from "./process.ts";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

const usage =
  "Usage: pnpm new-app <path> [--name <display name>] [--bundle-id <id>] [--analytics] [--payments lifetime|lifetime-rescue|subscription|subscription-rescue] [--widgets] [--live-activity] [--backup]\n";

function run(root: string, ...args: string[]): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    env: cleanEnv(root),
    encoding: "utf8",
  });
  return { status, stderr };
}

test.each([
  [[]],
  [["a", "b"]],
  [["--help"]],
  [["a", "--name"]],
  [["a", "--payments"]],
  [["a", "--payments", "--analytics"]],
])("%j prints the usage", (args) => {
  expect(run(repository(), ...args)).toEqual({ status: 2, stderr: usage });
});

test("an unknown way to earn fails with the values, and writes nothing", () => {
  const app = join(directory(), "daylight-arc");

  expect(run(repository(), app, "--payments", "credits")).toEqual({
    status: 1,
    stderr:
      'new-app: "credits" is no value of --payments: lifetime, lifetime-rescue, subscription or subscription-rescue\n',
  });
  expect(existsSync(app)).toBe(false);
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

/** A folder whose `pnpm` reads a catalog as the real one does, and runs nothing else. */
function quietPnpm(): string {
  const folder = directory();
  write(
    folder,
    "pnpm",
    '#!/bin/sh\n[ "$1" = config ] && PATH="${PATH#*:}" exec pnpm "$@"\nexit 0\n',
  );
  chmodSync(join(folder, "pnpm"), 0o755);
  return folder;
}

/** What `pnpm new-app` prints for an app whose setup runs nothing. */
function made(app: string, ...args: string[]): { status: number | null; stdout: string } {
  const root = starterRepository();
  const env = cleanEnv(root);
  const { status, stdout } = spawnSync(process.execPath, [cli, app, ...args], {
    cwd: root,
    env: { ...env, PATH: `${quietPnpm()}${delimiter}${env.PATH ?? ""}` },
    encoding: "utf8",
  });
  return { status, stdout };
}

test("with --analytics, says where the project key goes and asks for nothing", () => {
  const app = join(directory(), "daylight-arc");

  const { status, stdout } = made(app, "--analytics");

  expect(status).toBe(0);
  expect(stdout).toContain(`${app}/.env.local`);
  expect(stdout).toContain("EXPO_PUBLIC_POSTHOG_API_KEY");
});

test("with --payments, says where the RevenueCat key goes and which doc lists the products", () => {
  const app = join(directory(), "daylight-arc");

  const { status, stdout } = made(app, "--payments", "lifetime");

  expect(status).toBe(0);
  expect(stdout).toContain(`${app}/.env.local`);
  expect(stdout).toContain("EXPO_PUBLIC_REVENUECAT_KEY");
  expect(stdout).toContain(`${app}/docs/agents/payments.md`);
  expect(stdout).not.toContain("POSTHOG");
});

test.each(["--widgets", "--live-activity"])(
  "with %s, says what its first signed build needs",
  (flag) => {
    const app = join(directory(), "daylight-arc");

    const { status, stdout } = made(app, flag);

    expect(status).toBe(0);
    expect(stdout).toContain("eas-cli build");
    expect(stdout).toContain(`${app}/docs/agents/widgets.md`);
  },
);

test("with --backup, names the container to register and the doc that lists the screens", () => {
  const app = join(directory(), "daylight-arc");

  const { status, stdout } = made(app, "--backup");

  expect(status).toBe(0);
  expect(stdout).toContain("iCloud.com.byarcadia.daylightarc");
  expect(stdout).toContain(`${app}/docs/agents/backup.md`);
});

test("without an option, says nothing of a key", () => {
  const { status, stdout } = made(join(directory(), "daylight-arc"));

  expect(status).toBe(0);
  expect(stdout).not.toContain("_KEY");
});
