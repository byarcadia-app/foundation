// What the release app ships: the packages the iOS bundle holds and the native code autolinking builds in.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as z from "zod/mini";

import { readManifest } from "./manifest.ts";
import { DISK, readRequired, type Tree } from "./tree.ts";

/** Runs a CLI of the app's `node_modules/.bin` and gives its output; `env` replaces the process's. */
export type Run = (command: string, args: string[], env?: NodeJS.ProcessEnv) => string;

/** The CLIs run from `root`'s `node_modules/.bin`, errors of theirs shown on this terminal. */
export function runFrom(root: string): Run {
  return (command, args, env = process.env) =>
    execFileSync(join(root, "node_modules", ".bin", command), args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
      env,
    });
}

/**
 * The `name@version` of each package the bundle's source map names a file of.
 * `root` names the project's own files, which Metro lists from the root as `/node_modules/…`.
 */
export function bundledPackages(
  sources: readonly string[],
  { root, tree }: { root: string; tree: Tree },
): Set<string> {
  const dirs = new Set<string>();
  for (const source of sources) {
    const path = source.startsWith(`${root}/`) ? source.slice(root.length) : source;
    // The last `node_modules` names the package, so a copy nested under another counts as itself.
    const dir = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1];
    if (dir !== undefined) {
      dirs.add(dir);
    }
  }
  return new Set(
    [...dirs].map((dir) => {
      const inRoot = join(root, dir);
      return readManifest(tree, tree.realpath(inRoot) === null ? dir : inRoot).key;
    }),
  );
}

const SourceMap = z.object({ sources: z.array(z.string()) });

/** The `sources` of the production iOS bundle that `expo export` writes, from every source map. */
export function exportedSources(run: Run): string[] {
  const out = mkdtempSync(join(tmpdir(), "licences-"));
  // No `.env.local` and no public key, so the bundle, and the list, are the same on every machine.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("EXPO_PUBLIC_")),
  );
  try {
    run("expo", ["export", "--platform", "ios", "--source-maps", "--output-dir", out], {
      ...env,
      CI: "1",
      EXPO_NO_DOTENV: "1",
    });
    const dir = join(out, "_expo", "static", "js", "ios");
    return readdirSync(dir)
      .filter((name) => name.endsWith(".map"))
      .flatMap((name) => SourceMap.parse(JSON.parse(readRequired(DISK, join(dir, name)))).sources);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

const ExpoModules = z.object({
  modules: z.array(
    z.object({
      packageName: z.string(),
      packageVersion: z.string(),
      debugOnly: z.boolean(),
      // `$local` marks a module of the app's own `modules/`, which no package installs.
      exportedPackageName: z.optional(z.string()),
    }),
  ),
});
const NativeModules = z.object({
  dependencies: z.record(
    z.string(),
    z.object({
      root: z.string(),
      platforms: z.object({ ios: z.optional(z.nullable(z.unknown())) }),
    }),
  ),
});

/**
 * The `name@version` of each package whose native code autolinking builds into the release app: a
 * package such as `expo-font` ships native code the JS bundle may never import. A local module of
 * the app's `modules/` is the app's own work, not a package's.
 */
export function nativePackages(run: Run, tree: Tree): Set<string> {
  const autolink = <Schema extends z.ZodMiniType>(command: string, schema: Schema) =>
    schema.parse(
      JSON.parse(run("expo-modules-autolinking", [command, "--platform", "ios", "--json"])),
    );
  const expo = autolink("resolve", ExpoModules);
  const community = autolink("react-native-config", NativeModules);
  return new Set([
    ...expo.modules
      .filter((module) => !module.debugOnly && module.exportedPackageName !== "$local")
      .map((module) => `${module.packageName}@${module.packageVersion}`),
    ...Object.values(community.dependencies)
      .filter((dependency) => dependency.platforms.ios != null)
      .map((dependency) => readManifest(tree, dependency.root).key),
  ]);
}
