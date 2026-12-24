import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as z from "zod/mini";

import { makeApp } from "./app.ts";
import type { Overrides } from "./app.ts";
import { identityOf } from "./identity.ts";
import { agentSkills } from "./manifest.ts";
import { git, outputOf } from "./process.ts";
import type { Run } from "./process.ts";
import { format, install, setUp, skillsSync } from "./setup.ts";
import { manifestAt, unitsAt } from "./sources.ts";
import type { Unit } from "./sources.ts";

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

/** The units the app is made of: what it installs, and each workspace unit one of those lists. */
export function unitsOfApp(root: string, ref: string): Unit[] {
  const units = unitsAt(root, ref);
  const listed = (dir: string): string[] => {
    const { dependencies, devDependencies, peerDependencies } = manifestAt(root, ref, dir);
    return Object.entries({ ...dependencies, ...devDependencies, ...peerDependencies })
      .filter(([, specifier]) => specifier.startsWith("workspace:"))
      .map(([name]) => name);
  };
  const names = [...listed("starter"), agentSkills];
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

/** Whether HEAD changes anything the app is made of, since it left `base`. */
export function changesApp(root: string, base: string): boolean {
  const changed = git(root, ["diff", "--name-only", "--no-renames", `${base}...HEAD`]).split("\n");
  const inputs = [...rootInputs, ...unitsOfApp(root, "HEAD").map(({ dir }) => `${dir}/`)];
  return changed.some((file) =>
    inputs.some((input) => (input.endsWith("/") ? file.startsWith(input) : file === input)),
  );
}

/** Packs each public unit of the app into `destination`, and returns where each tarball is. */
function packed(root: string, destination: string): Overrides {
  const tarballs = unitsOfApp(root, "HEAD")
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

/** The app's Gate: its agentic config's, or the scripts the Starter holds while it declares none. */
export function gate(app: string, run: Run): boolean {
  if (existsSync(join(app, ".ai", "agentic.config.json"))) {
    return run("pnpm", ["exec", "dw-sdlc", "gate"], app);
  }
  const scripts = ["generate:types", "format", "lint", "typecheck", "test"].map((script) => [
    "run",
    script,
  ]);
  return [...scripts, ["peers", "check"]].every((args) => run("pnpm", args, app));
}

/**
 * Builds and packs the Packages and Tools of HEAD, makes an app from the Starter of HEAD that
 * installs them in place of the published ones, and runs its Gate. It removes the app either way.
 */
export function checkNewApp(root: string, run: Run): boolean {
  // A tarball holds the `dist` the build writes.
  if (!run("pnpm", ["run", "build"], root)) {
    return false;
  }
  const directory = mkdtempSync(join(tmpdir(), "new-app-check-"));
  try {
    const app = join(directory, "gate-check");
    makeApp(root, {
      ref: "HEAD",
      target: app,
      identity: identityOf(app, {}),
      overrides: packed(root, join(directory, "tarballs")),
    });
    const left = setUp(app, [install, format, skillsSync], run);
    if (left.length > 0) {
      console.error(`These failed in the app made from the Starter: ${left.join(", ")}`);
      return false;
    }
    // A Check reads the files git tracks, and a fresh app tracks none.
    git(app, ["add", "--all"]);
    return gate(app, run);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
