import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vite-plus/test";

import { newApp } from "#src/new-app.ts";
import type { Options } from "#src/new-app.ts";
import { cleanEnv } from "#src/process.ts";
import type { Manifest } from "#src/sources.ts";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), "utf8");
}

export function json(value: Manifest): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/** An empty directory, removed once the test finishes. */
export function directory(): string {
  const path = mkdtempSync(join(tmpdir(), "new-app-"));
  onTestFinished(() => {
    rmSync(path, { recursive: true, force: true });
  });
  return path;
}

export function git(root: string, args: string[], date = "2026-01-01T00:00:00Z"): string {
  const settings = [
    "user.name=Test",
    "user.email=test@example.com",
    "commit.gpgsign=false",
    "tag.gpgsign=false",
    "core.hooksPath=/dev/null",
    // A detached maintenance run would still write while the test removes the repository.
    "gc.auto=0",
    "maintenance.auto=false",
  ].flatMap((setting) => ["-c", setting]);
  return execFileSync("git", [...settings, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...cleanEnv(root), GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date },
  });
}

export function commit(root: string, date?: string): void {
  git(root, ["add", "-A"], date);
  git(root, ["commit", "--quiet", "--message", "change"], date);
}

function unit(root: string, dir: string, manifest: Manifest): void {
  write(root, `${dir}/package.json`, json(manifest));
}

export const starterManifest = {
  name: "starter",
  private: true,
  dependencies: {
    "@byarcadia-app/ui": "workspace:*",
    expo: "catalog:",
  },
  devDependencies: {
    "@byarcadia-app/agent-skills": "workspace:*",
    "@byarcadia-app/scripts": "workspace:*",
    "@types/node": "catalog:starter",
  },
};

/** The Starter's files that hold its placeholder, and ones that must stay as they are. */
function starter(root: string): void {
  write(root, "starter/package.json", json(starterManifest));
  write(
    root,
    "starter/app.config.ts",
    'const BUNDLE_ID = "com.byarcadia.starter";\nconst NAME = "Starter";\nconst slug = "starter";\n',
  );
  write(root, "starter/src/infra/storage/index.ts", 'const key = "@starter/color-scheme";\n');
  write(root, "starter/.agents/skills/tdd/SKILL.md", "Start from a starter test.\n");
  write(root, "starter/skills-lock.json", '{ "skills": { "tdd": { "source": "a/starter" } } }\n');
  write(root, "starter/AGENTS.md", "# Starter\n");
  symlinkSync("AGENTS.md", join(root, "starter/CLAUDE.md"));
}

/**
 * A git repository that holds what an app is made of, with one release tagged: a Starter, the units
 * it installs, the catalog and the root manifest.
 */
export function repository(): string {
  const root = directory();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  write(root, "package.json", json({ name: "foundation", packageManager: "pnpm@12.16.0" }));
  write(
    root,
    "pnpm-workspace.yaml",
    [
      "packages:",
      "  - packages/*",
      "  - tools/*",
      "  - starter",
      "catalog:",
      "  # A comment.",
      "  expo: 58.0.26",
      "catalogs:",
      "  starter:",
      '    "@types/node": 24.19.4',
      "",
    ].join("\n"),
  );
  unit(root, "packages/analytics", { name: "@byarcadia-app/analytics", version: "0.2.7" });
  unit(root, "packages/backup", { name: "@byarcadia-app/backup", version: "0.1.0" });
  unit(root, "packages/ui", { name: "@byarcadia-app/ui", version: "0.24.0" });
  unit(root, "packages/agent-skills", { name: "@byarcadia-app/agent-skills", version: "0.4.4" });
  unit(root, "packages/payments", { name: "@byarcadia-app/payments", version: "0.9.1" });
  unit(root, "tools/scripts", {
    name: "@byarcadia-app/scripts",
    version: "0.8.0",
    devDependencies: { "@byarcadia-app/tool-shared": "workspace:*" },
  });
  unit(root, "tools/tool-shared", {
    name: "@byarcadia-app/tool-shared",
    version: "0.0.0",
    private: true,
  });
  starter(root);
  commit(root);
  git(root, ["tag", "@byarcadia-app/ui@0.24.0"]);
  return root;
}

const foundation = fileURLToPath(new URL("../../../", import.meta.url));

/**
 * A git repository with one release that holds this checkout's own Starter, catalog and manifests,
 * so what an app is made of is what Foundation ships.
 */
export function starterRepository(): string {
  const root = directory();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  const files = git(foundation, [
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "--",
    "starter",
    "tools/new-app/template",
    "package.json",
    "pnpm-workspace.yaml",
    "packages/*/package.json",
    "tools/*/package.json",
  ]);
  for (const file of files.split("\n").filter((path) => path !== "")) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    cpSync(join(foundation, file), join(root, file), { verbatimSymlinks: true });
  }
  commit(root);
  git(root, ["tag", "@byarcadia-app/ui@0.24.0"]);
  return root;
}

/** Makes an app from this checkout's Starter with the options given. */
export function appWith(options: Omit<Options, "path">): string {
  const app = join(directory(), "daylight-arc");
  newApp(starterRepository(), { path: app, ...options });
  return app;
}

/** The files of `app` under `paths` that match `pattern`, whatever the case. */
export function filesWith(app: string, pattern: string, paths: string[] = ["."]): string[] {
  const { status, stdout } = spawnSync(
    "git",
    ["grep", "--untracked", "-liIE", pattern, "--", ...paths],
    { cwd: app, encoding: "utf8" },
  );
  // `git grep` exits 1 when no file matches, and higher when it cannot search.
  if (status !== 0 && status !== 1) {
    throw new Error(`git grep cannot search ${app}`);
  }
  return stdout.split("\n").filter((file) => file !== "");
}
