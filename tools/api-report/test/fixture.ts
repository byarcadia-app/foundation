import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

export function git(root: string, ...args: string[]): string {
  const identity = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com"];
  const quiet = ["-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"];
  return execFileSync("git", [...identity, ...quiet, ...args], { cwd: root, encoding: "utf8" });
}

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** An empty git repository that ignores `dist`, removed once the test finishes. */
export function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "api-report-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  git(root, "init", "--quiet", "--initial-branch=main");
  write(root, ".gitignore", "dist\n");
  return root;
}

/** Commits the whole tree and returns the commit. */
export function commit(root: string): string {
  git(root, "add", "--all");
  git(root, "commit", "--quiet", "--allow-empty", "--message", "fixture");
  return git(root, "rev-parse", "HEAD").trim();
}
