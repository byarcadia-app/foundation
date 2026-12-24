import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { rename } from "./identity.ts";
import type { Identity } from "./identity.ts";
import { appManifest } from "./manifest.ts";
import { cleanEnv, git, inTemporaryDirectory, outputOf } from "./process.ts";
import { catalogsAt, manifestAt, unitsAt } from "./sources.ts";
import type { Manifest } from "./sources.ts";

/** The settings of an app's `pnpm-workspace.yaml` but the two that follow from its dependencies. */
const workspaceTemplate = fileURLToPath(
  new URL("../template/pnpm-workspace.yaml", import.meta.url),
);

/** What the skills sync wrote, whose hashes `skills-lock.json` records. */
const synced = /^(?:\.agents\/|\.claude\/skills\/|skills-lock\.json$)/;

const overridesHeader = `
# pnpm installs a missing peer at its newest release, which the SDK's React and React Native do not
# satisfy. Each moves with them, and goes once the app lists it or the newest release satisfies them.
overrides:
`;

/** What the skills sync links from \`node_modules\`, which git keeps no copy of. */
const linkedSkills = ["/.agents/skills/byarcadia-app-*", "/.claude/skills/byarcadia-app-*"];

function ignoreLinkedSkills(directory: string): void {
  const path = join(directory, ".gitignore");
  const content = existsSync(path) ? readFileSync(path, "utf8") : "";
  const missing = linkedSkills.filter((line) => !content.split("\n").includes(line));
  if (missing.length > 0) {
    const ending = content === "" || content.endsWith("\n") ? "" : "\n";
    writeFileSync(path, `${content}${ending}${missing.join("\n")}\n`);
  }
}

/** The peers an app does not list, at the versions that go with the ones it does. */
function sdkPeers({ react, "react-native": reactNative }: Record<string, string> = {}): Overrides {
  return {
    ...(react === undefined ? {} : { "react-dom": react }),
    ...(reactNative === undefined ? {} : { "@react-native/metro-config": reactNative }),
  };
}

/** A `pnpm-workspace.yaml` that denies pnpm's own link of each Package's skill. */
function workspaceFile({ dependencies, devDependencies }: Manifest, overrides: Overrides): string {
  const permissions = Object.keys({ ...dependencies, ...devDependencies })
    .filter((name) => name.startsWith("@byarcadia-app/"))
    .toSorted()
    .map((name) => `  ${JSON.stringify(name)}:\n    skills: false\n`);
  const overridden = Object.entries({ ...sdkPeers(dependencies), ...overrides }).map(
    ([name, version]) => `  ${JSON.stringify(name)}: ${JSON.stringify(version)}\n`,
  );
  return [
    readFileSync(workspaceTemplate, "utf8"),
    "\n# `skills sync` links each Package's skill; pnpm's own link would be a second one.\n",
    "permissions:\n",
    ...permissions,
    ...(overridden.length > 0 ? [overridesHeader, ...overridden] : []),
  ].join("");
}

/** Writes the Starter as `ref` holds it into `directory`. */
function extractStarter(root: string, ref: string, directory: string): void {
  const archive = outputOf("git", ["archive", "--format=tar", ref, "starter"], root);
  const unpacked = spawnSync("tar", ["-x", "-C", directory, "--strip-components=1"], {
    env: cleanEnv(root),
    input: archive,
  });
  if (unpacked.status !== 0) {
    throw new Error(`cannot unpack the Starter: ${unpacked.stderr.toString("utf8")}`);
  }
}

/** Sets the app's name and bundle id in every text file the Starter's own code holds. */
function renameIn(directory: string, identity: Identity): void {
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    if (!entry.isFile() || synced.test(relative(directory, path))) {
      continue;
    }
    const content = readFileSync(path, "utf8");
    const renamed = rename(content, identity);
    // A NUL marks a binary file, which a rewrite as text would break.
    if (renamed !== content && !content.includes("\0")) {
      writeFileSync(path, renamed);
    }
  }
}

/** Versions that replace what the registry holds, by name. */
export type Overrides = Record<string, string>;

export type AppToMake = {
  /** The commit the Starter, the versions and the catalog are read from. */
  ref: string;
  target: string;
  identity: Identity;
  overrides?: Overrides;
};

/**
 * Makes the app at `target` from the repository at `root` as `ref` holds it, as a git repository
 * with no commit. It builds the app apart and copies it last, so a failed read writes nothing.
 */
export function makeApp(root: string, { ref, target, identity, overrides = {} }: AppToMake): void {
  const { packageManager } = manifestAt(root, ref, ".");
  if (packageManager === undefined) {
    throw new Error("package.json names no packageManager");
  }
  const manifest = appManifest(manifestAt(root, ref, "starter"), identity.slug, {
    units: unitsAt(root, ref),
    catalogs: catalogsAt(root, ref),
    packageManager,
  });
  inTemporaryDirectory((directory) => {
    // Not the temporary directory itself, whose owner-only mode the app's folder would take.
    const staging = join(directory, "app");
    mkdirSync(staging);
    extractStarter(root, ref, staging);
    renameIn(staging, identity);
    ignoreLinkedSkills(staging);
    writeFileSync(join(staging, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    writeFileSync(join(staging, "pnpm-workspace.yaml"), workspaceFile(manifest, overrides));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(staging, target, { recursive: true, verbatimSymlinks: true });
  });
  git(target, ["init", "--quiet", "--initial-branch=main"]);
}
