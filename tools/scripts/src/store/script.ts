// What every store command shares: `Refusal`, the error that ends a run before what it was asked to do, the
// entry point that prints it and exits 1, and the repository the command runs in — its root, a path as a
// person reads it, git's uncommitted edits under a path.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";

import { AscError } from "./asc.ts";

/** Why the run ends before what it was asked to do; the entry point prints it and exits 1. */
export class Refusal extends Error {}

/**
 * Runs `main` as the script `name` and gives the exit code for `process.exitCode`: a `Refusal` or
 * an `AscError` is printed as the script's line and is 1; any other error is a bug, and is thrown
 * with its stack.
 */
export async function runScript(name: string, main: () => Promise<void>): Promise<0 | 1> {
  try {
    await main();
    return 0;
  } catch (error) {
    if (!(error instanceof Refusal || error instanceof AscError)) {
      throw error;
    }
    console.error(`${name} — ${error.message}`);
    return 1;
  }
}

/** `path` relative to the repo at `root` when it is inside it, as a person reads it. */
export function shownPath(root: string, path: string): string {
  const inRepo = relative(root, resolve(path));
  return inRepo === ".." || inRepo.startsWith(`..${sep}`) ? resolve(path) : inRepo;
}

// The variables that tie git to one repository, as git lists them, read at the first call. A hook
// exports GIT_DIR, which would aim git at the hook's repository instead of the directory it runs in.
let repositoryVars: Set<string> | undefined;

function environmentWithoutRepository(): NodeJS.ProcessEnv {
  repositoryVars ??= new Set(
    spawnSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" })
      .stdout.split("\n")
      .filter(Boolean),
  );
  const vars = repositoryVars;
  const env = { ...process.env };
  for (const name of vars) {
    delete env[name];
  }
  return env;
}

/**
 * `git <args>` in `cwd`, the repository there and no other, without the optional index lock a
 * status takes: the repositories the scripts look at are only read.
 */
export function git(cwd: string, args: string[]): { ok: boolean; out: string; err: string } {
  const result = spawnSync("git", ["--no-optional-locks", ...args], {
    cwd,
    encoding: "utf8",
    env: environmentWithoutRepository(),
  });
  return {
    ok: result.status === 0,
    out: result.stdout,
    err: (result.error?.message ?? result.stderr).trim(),
  };
}

/**
 * The git top level of `cwd`, the root of the Consumer App whose `store/` a command reads, or a
 * refusal when `cwd` is in no repository.
 */
export function repositoryRoot(cwd: string): string {
  const top = git(cwd, ["rev-parse", "--show-toplevel"]);
  if (!top.ok) {
    throw new Refusal(`${cwd} is in no git repository: ${top.err}`);
  }
  return top.out.trim();
}

/** `path`, or its closest ancestor that exists: where git can run before a first pull or import creates it. */
function closestDirectory(path: string): string {
  return existsSync(path) ? path : closestDirectory(dirname(path));
}

/**
 * The `git status` lines under `paths`, untracked files among them, in the repository `under` is in
 * — or its closest ancestor that exists, before a first pull or import creates it. `shown` names
 * the paths when git cannot tell.
 */
export function uncommittedEdits(under: string, paths: string[], shown: string): string[] {
  const status = git(closestDirectory(under), [
    "status",
    "--porcelain",
    "--untracked-files=all",
    "--",
    ...paths,
  ]);
  if (!status.ok) {
    throw new Refusal(`cannot tell whether ${shown} holds uncommitted edits: ${status.err}`);
  }
  return status.out.split("\n").filter(Boolean);
}
