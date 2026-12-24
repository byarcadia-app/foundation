import { lstatSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { makeApp } from "./app.ts";
import { identityOf } from "./identity.ts";
import type { Identity } from "./identity.ts";
import { git } from "./process.ts";
import { describe, lastRelease } from "./release.ts";
import type { Release } from "./release.ts";

export type Options = {
  /** Where the app goes, from the repository's root or absolute. */
  path: string;
  name?: string | undefined;
  bundleId?: string | undefined;
};

export type Made = { app: string; identity: Identity; release: Release };

function exists(path: string): boolean {
  return lstatSync(path, { throwIfNoEntry: false }) !== undefined;
}

function holdsStarter(root: string, commit: string): boolean {
  return git(root, ["ls-tree", "--name-only", commit, "--", "starter/package.json"]) !== "";
}

/**
 * Makes a new app from the Starter of the last release of the repository at `root`. Everything is
 * checked before anything is written, so a refusal writes nothing.
 */
export function newApp(root: string, { path, name, bundleId }: Options): Made {
  const app = resolve(root, path);
  const identity = identityOf(app, { name, bundleId });
  const within = relative(root, app);
  if (!within.startsWith("..") && !isAbsolute(within)) {
    throw new Error(`${app} is inside this repository: an app goes beside it`);
  }
  if (exists(app)) {
    throw new Error(`${app} exists`);
  }
  const release = lastRelease(root);
  if (release === undefined) {
    throw new Error("This clone holds no release tag: fetch the tags with `git fetch --tags`");
  }
  if (!holdsStarter(root, release.commit)) {
    throw new Error(
      `The last release, ${describe(release)}, holds no starter/. Nothing is written: an app can be made once a release holds it.`,
    );
  }
  makeApp(root, { ref: release.commit, target: app, identity });
  return { app, identity, release };
}
