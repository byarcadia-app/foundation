import { execFileSync } from "node:child_process";

/** Runs git in `root`; a failure throws with git's own message. */
export function git(root: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** A git repository at `root`, read as it stood at commit `base`. */
export type Checkout = { root: string; base: string };

/** Each file under `dir` at the commit whose name `keep` accepts, by its path relative to `dir`. */
export function filesAt(
  { root, base }: Checkout,
  dir: string,
  keep: (path: string) => boolean,
): Map<string, string> {
  const paths = git(root, ["ls-tree", "-r", "-z", "--name-only", base, "--", `${dir}/`])
    .split("\0")
    .filter((path) => path !== "");
  return new Map(
    paths
      .map((path) => [path.slice(dir.length + 1), path] as const)
      .filter(([relative]) => keep(relative))
      .map(([relative, path]) => [relative, git(root, ["show", `${base}:${path}`])]),
  );
}
