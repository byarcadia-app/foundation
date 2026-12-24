import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve, sep } from "node:path";

/** What the pnpm script that runs this Tool sets, and no command in another repository may see. */
const inherited =
  /^(?:npm_lifecycle_|npm_package_|npm_command$|pnpm_config_verify_deps_before_run$|PNPM_SCRIPT_SRC_DIR$|INIT_CWD$|GIT_(?:DIR|WORK_TREE|INDEX_FILE)$)/;

/**
 * The environment a command in another directory runs with: without what pnpm sets for a script of
 * the repository at `root`, and without its `node_modules/.bin` folders on the `PATH`.
 */
export function cleanEnv(root: string): NodeJS.ProcessEnv {
  const inside = `${resolve(root)}${sep}`;
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !inherited.test(key)),
  );
  env.PATH = (process.env.PATH ?? "")
    .split(delimiter)
    .filter((entry) => !resolve(entry).startsWith(inside))
    .join(delimiter);
  return env;
}

/** What `command` printed, or an error that holds what it said on stderr. */
export function outputOf(command: string, args: string[], cwd: string): Buffer {
  const result = spawnSync(command, args, {
    cwd,
    env: cleanEnv(cwd),
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error !== undefined) {
    throw new Error(`cannot run \`${command}\`: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`\`${command} ${args.join(" ")}\` failed:\n${result.stderr.toString("utf8")}`);
  }
  return result.stdout;
}

export function git(root: string, args: string[]): string {
  return outputOf("git", args, root).toString("utf8").trim();
}

/** Runs `command` in `cwd` with its output on the terminal, and says whether it exited 0. */
export type Run = (command: string, args: string[], cwd: string) => boolean;

/** A `Run` for the repository at `root`, which a command in another directory must not see. */
export function runner(root: string): Run {
  const env = cleanEnv(root);
  return (command, args, cwd) =>
    spawnSync(command, args, { cwd, env, stdio: "inherit" }).status === 0;
}

/** What `body` returns for an empty directory, which is removed afterwards. */
export function inTemporaryDirectory<Result>(body: (directory: string) => Result): Result {
  const directory = mkdtempSync(join(tmpdir(), "new-app-"));
  try {
    return body(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
