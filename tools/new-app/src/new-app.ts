import { existsSync, lstatSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

import { makeApp } from "./app.ts";
import { identityOf } from "./identity.ts";
import type { Identity } from "./identity.ts";
import { missingOption, paymentsModelOf } from "./options.ts";
import { git } from "./process.ts";
import { describe, fetchReleases, lastRelease } from "./release.ts";
import type { Release } from "./release.ts";
import { holds } from "./sources.ts";

export type Options = {
  /** Where the app goes, from the repository's root or absolute. */
  path: string;
  name?: string | undefined;
  bundleId?: string | undefined;
  /** Whether the app is made with `@byarcadia-app/analytics`. */
  analytics?: boolean | undefined;
  /** How the app earns, one of `paymentsModels`. An app without it sells nothing. */
  payments?: string | undefined;
  /** Whether the app starts with a Home Screen widget. */
  widgets?: boolean | undefined;
  /** Whether the app starts with a Live Activity. */
  liveActivity?: boolean | undefined;
  /** Whether the app is made with `@byarcadia-app/backup`. */
  backup?: boolean | undefined;
};

export type Made = { app: string; identity: Identity; release: Release };

function exists(path: string): boolean {
  return lstatSync(path, { throwIfNoEntry: false }) !== undefined;
}

/** `path` with the symlinks of the part of it that exists resolved. */
function real(path: string): string {
  return existsSync(path) ? realpathSync(path) : join(real(dirname(path)), basename(path));
}

/** Whether `path` is in the checkout at `root`, or in the main one of its linked worktree. */
function insideRepository(root: string, path: string): boolean {
  const common = git(root, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  return [root, dirname(common)].some((checkout) => {
    const within = relative(real(checkout), real(path));
    return !within.startsWith("..") && !isAbsolute(within);
  });
}

/**
 * Makes a new app from the Starter of the last release of the repository at `root`. The name, the
 * options and the path are checked first, then the tags of `origin` fetched, and `warn` told when
 * they cannot be. Everything is read before anything is written, so a refusal writes no app.
 */
export function newApp(
  root: string,
  { path, name, bundleId, payments, ...switches }: Options,
  warn: (message: string) => void = console.error,
): Made {
  const app = resolve(root, path);
  const identity = identityOf(app, { name, bundleId });
  const options = { ...switches, payments: paymentsModelOf(payments) };
  if (insideRepository(root, app)) {
    throw new Error(`${app} is inside this repository: an app goes beside it`);
  }
  if (exists(app)) {
    throw new Error(`${app} exists`);
  }
  const unfetched = fetchReleases(root);
  if (unfetched !== undefined) {
    warn(`The tags of origin are not fetched, so this takes the newest one of this clone.`);
    warn(unfetched);
  }
  const release = lastRelease(root);
  if (release === undefined) {
    throw new Error("This clone holds no release tag: fetch the tags with `git fetch --tags`");
  }
  if (!holds(root, release.commit, "starter/package.json")) {
    throw new Error(
      `The last release, ${describe(release)}, holds no starter/. Nothing is written: an app can be made once a release holds it.`,
    );
  }
  const missing = missingOption(options, { root, ref: release.commit });
  if (missing !== undefined) {
    throw new Error(
      `The last release, ${describe(release)}, holds no ${missing} option. Nothing is written: --${missing} works once a release holds it.`,
    );
  }
  makeApp(root, { ref: release.commit, target: app, identity, options });
  return { app, identity, release };
}
