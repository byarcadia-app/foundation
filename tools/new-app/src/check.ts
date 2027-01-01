import { join } from "node:path";

import * as z from "zod/mini";

import { makeApp } from "./app.ts";
import type { Overrides } from "./app.ts";
import { identityOf } from "./identity.ts";
import { withOptions } from "./options.ts";
import type { AppOptions } from "./options.ts";
import { git, inTemporaryDirectory, outputOf } from "./process.ts";
import type { Run } from "./process.ts";
import { mcpSetup, setUp, setupSteps } from "./setup.ts";
import { manifestAt, unitsAt } from "./sources.ts";
import type { Manifest, Unit } from "./sources.ts";

/** What the app or the tarballs it installs are built from, beside the units' own folders. */
const rootInputs = [
  "starter/",
  "tools/new-app/",
  ".github/workflows/new-app.yaml",
  "pack.base.ts",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "tsconfig.base.json",
  "tsconfig.node.json",
  "tsconfig.package.json",
];

/** What `pnpm pack --json` prints: the unit's name and the tarball's path. */
const packedSchema = z.object({ name: z.string(), filename: z.string() });

/**
 * Every option at once, so one app beside the bare one covers them all. The values of `--payments`
 * share their wiring: they differ in one doc.
 */
const everyOption: AppOptions = {
  analytics: true,
  payments: "subscription-rescue",
  widgets: true,
  liveActivity: true,
  backup: true,
};

/** The names of `manifest`'s dependencies that are units of the workspace. */
function workspaceNames({ dependencies, devDependencies, peerDependencies }: Manifest): string[] {
  return Object.entries({ ...dependencies, ...devDependencies, ...peerDependencies })
    .filter(([, specifier]) => specifier.startsWith("workspace:"))
    .map(([name]) => name);
}

/** The units an app with `options` is made of: what it installs, and each workspace unit those list. */
export function unitsOfApp(root: string, ref: string, options: AppOptions): Unit[] {
  const units = unitsAt(root, ref);
  const listed = (dir: string): string[] => workspaceNames(manifestAt(root, ref, dir));
  const names = workspaceNames(withOptions(manifestAt(root, ref, "starter"), options));
  const found = new Map<string, Unit>();
  for (const name of names) {
    const unit = units.get(name);
    if (unit !== undefined && !found.has(name)) {
      found.set(name, unit);
      names.push(...listed(unit.dir));
    }
  }
  return [...found.values()];
}

/** Whether HEAD changes anything an app, with every option or none, is made of, since `base`. */
export function changesApp(root: string, base: string): boolean {
  const changed = git(root, ["diff", "--name-only", "--no-renames", `${base}...HEAD`]).split("\n");
  const units = unitsOfApp(root, "HEAD", everyOption);
  const inputs = [...rootInputs, ...units.map(({ dir }) => `${dir}/`)];
  return changed.some((file) =>
    inputs.some((input) => (input.endsWith("/") ? file.startsWith(input) : file === input)),
  );
}

/** Packs each public unit of `units` into `destination`, and returns where each tarball is. */
function packed(root: string, units: Unit[], destination: string): Overrides {
  const tarballs = units
    .filter(({ manifest }) => manifest.private !== true)
    .map(({ dir }): [string, string] => {
      const json = outputOf(
        "pnpm",
        ["pack", "--json", "--pack-destination", destination],
        join(root, dir),
      );
      const { name, filename } = packedSchema.parse(JSON.parse(json.toString("utf8")));
      return [name, `file:${filename}`];
    });
  return Object.fromEntries(tarballs);
}

type AppToCheck = { target: string; options: AppOptions; tarballs: Overrides };

/** Who signs the app's first commit, which no settings of the machine may stop. */
const author = [
  "user.name=new-app",
  "user.email=new-app@example.com",
  "commit.gpgsign=false",
].flatMap((setting) => ["-c", setting]);

/**
 * Whether the install turned the app's git hooks on, and they pass its first commit with nothing to
 * fix: a hook's fix would hide the file from the Gate.
 */
function passesFirstCommit(run: Run, app: string): boolean {
  if (git(app, ["config", "--default", "", "--get", "core.hooksPath"]) !== ".husky/_") {
    console.error("The install left the app's git hooks off.");
    return false;
  }
  if (!run("git", ["add", "--all"], app)) {
    return false;
  }
  const staged = git(app, ["write-tree"]);
  const message = "chore: start the app from the Starter";
  return (
    run("git", [...author, "commit", "--quiet", "--message", message], app) &&
    git(app, ["rev-parse", "HEAD^{tree}"]) === staged
  );
}

/**
 * Makes an app from the Starter of HEAD that installs `tarballs`, and says whether its installed peers
 * satisfy each other and it passes its first commit and its Gate.
 */
function appPasses(root: string, run: Run, { target, options, tarballs }: AppToCheck): boolean {
  const names = new Set(unitsOfApp(root, "HEAD", options).map(({ manifest }) => manifest.name));
  makeApp(root, {
    ref: "HEAD",
    target,
    identity: identityOf(target, {}),
    options,
    overrides: Object.fromEntries(Object.entries(tarballs).filter(([name]) => names.has(name))),
  });
  const steps = setupSteps({ analytics: options.analytics === true }).filter(
    (step) => step !== mcpSetup,
  );
  const left = setUp(target, steps, run);
  if (left.length > 0) {
    console.error(`These failed in the app made from the Starter: ${left.join(", ")}`);
    return false;
  }
  // An option may add what turns an optional peer on, which the Starter's own install never checks.
  return (
    run("pnpm", ["peers", "check"], target) &&
    passesFirstCommit(run, target) &&
    run("pnpm", ["run", "check"], target)
  );
}

/**
 * Builds and packs the Packages and Tools of HEAD, makes an app with no option and one with every
 * option from the Starter of HEAD, each installing them in place of the published ones, and runs each
 * app's peers check, first commit and Gate. It removes the apps either way.
 */
export function checkNewApp(root: string, run: Run): boolean {
  // A tarball holds the `dist` the build writes.
  if (!run("pnpm", ["run", "build"], root)) {
    return false;
  }
  return inTemporaryDirectory((directory) => {
    const units = unitsOfApp(root, "HEAD", everyOption);
    const tarballs = packed(root, units, join(directory, "tarballs"));
    const forms = [
      { form: "with no option", name: "gate-check", options: {} },
      { form: "with every option", name: "gate-check-options", options: everyOption },
    ];
    const passes = forms.map(({ form, name, options }) => {
      console.log(`An app ${form}:`);
      const target = join(directory, name);
      const passed = appPasses(root, run, { target, options, tarballs });
      if (!passed) {
        console.error(`The app ${form} does not pass.`);
      }
      return passed;
    });
    return passes.every(Boolean);
  });
}
