import { git } from "./process.ts";

/** The tags the release workflow writes, one for each Package and Tool it publishes. */
const releaseTags = "@byarcadia-app/";

export type Release = {
  commit: string;
  /** What the release published, each as `@byarcadia-app/<name>@<version>`. */
  tags: string[];
  /** The day of the commit, as `2026-12-22`. */
  date: string;
};

/** The release whose commit is the newest, or `undefined` in a clone that holds no release tag. */
export function lastRelease(root: string): Release | undefined {
  const newest = git(root, [
    "for-each-ref",
    "--count=1",
    "--sort=-creatordate",
    "--format=%(refname:short)",
    `refs/tags/${releaseTags}`,
  ]);
  if (newest === "") {
    return undefined;
  }
  const commit = git(root, ["rev-parse", `${newest}^{commit}`]);
  return {
    commit,
    tags: git(root, ["tag", "--points-at", commit, "--list", `${releaseTags}*`]).split("\n"),
    date: git(root, ["show", "--no-patch", "--format=%cs", commit]),
  };
}

export function describe({ commit, tags, date }: Release): string {
  return `${tags.join(", ")} (${commit.slice(0, 7)}, ${date})`;
}

/** Brings the release tags of `origin`, and says why when it cannot. */
export function fetchReleases(root: string): string | undefined {
  if (!git(root, ["remote"]).split("\n").includes("origin")) {
    return undefined;
  }
  try {
    git(root, ["fetch", "--quiet", "--tags", "origin"]);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
