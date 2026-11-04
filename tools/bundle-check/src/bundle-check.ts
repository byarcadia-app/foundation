import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as z from "zod/mini";

/** The Tool's directory: the app installs each of its devDependencies, as pnpm linked them here. */
const toolDir = fileURLToPath(new URL("../", import.meta.url));

/** Foundation's `node_modules`, which holds the real paths of the links. Metro watches it. */
const storeDir = join(toolDir, "..", "..", "node_modules");

export type BundleRun = {
  /** Whether `expo export` bundled the app. */
  ok: boolean;
  /** What `expo export` printed, stdout then stderr. */
  output: string;
};

type Packed = { name: string; filename: string };

const manifestSchema = z.object({ private: z.optional(z.boolean()) });

const toolManifestSchema = z.object({ devDependencies: z.record(z.string(), z.string()) });

const packedSchema = z.object({ name: z.string(), filename: z.string() });

function isPublic(dir: string): boolean {
  const path = join(dir, "package.json");
  return manifestSchema.parse(JSON.parse(readFileSync(path, "utf8"))).private !== true;
}

/** The directories under `root/packages` whose Package is not private. */
function publicPackages(root: string): string[] {
  const packagesDir = join(root, "packages");
  return readdirSync(packagesDir)
    .map((name) => join(packagesDir, name))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .filter((dir) => isPublic(dir));
}

/** Packs the Package in `dir` into `destination` as `pnpm publish` would. */
function pack(dir: string, destination: string): Packed {
  const json = execFileSync("pnpm", ["pack", "--json", "--pack-destination", destination], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return packedSchema.parse(JSON.parse(json));
}

/** Unpacks a tarball where an install puts it, without fetching its `dependencies`. */
function install(app: string, { name, filename }: Packed): void {
  const target = join(app, "node_modules", name);
  mkdirSync(target, { recursive: true });
  execFileSync("tar", ["-xzf", filename, "-C", target, "--strip-components=1"]);
}

/** Links each module the fixture installs into the app, as pnpm links an app's dependencies. */
function linkFixtureModules(app: string): void {
  const manifest = readFileSync(join(toolDir, "package.json"), "utf8");
  const { devDependencies } = toolManifestSchema.parse(JSON.parse(manifest));
  for (const name of Object.keys(devDependencies)) {
    const link = join(app, "node_modules", name);
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(realpathSync(join(toolDir, "node_modules", name)), link, "dir");
  }
}

/** The app's entry: it imports every Package and registers a root component that renders nothing. */
function entry(names: string[]): string {
  const imports = names.map((name, index) => `import * as p${index} from ${JSON.stringify(name)};`);
  const namespaces = names.map((_, index) => `p${index}`).join(", ");
  return [
    'import { registerRootComponent } from "expo";',
    ...imports,
    "",
    "// Kept in reach, so no step of the bundler drops a Package's code.",
    `globalThis.bundleCheck = [${namespaces}];`,
    "",
    "registerRootComponent(function App() {",
    "  return null;",
    "});",
    "",
  ].join("\n");
}

function writeApp(app: string, names: string[]): void {
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ name: "bundle-check-app", private: true, main: "index.js" }),
  );
  writeFileSync(
    join(app, "app.json"),
    JSON.stringify({ expo: { name: "bundle-check", slug: "bundle-check" } }),
  );
  writeFileSync(
    join(app, "metro.config.js"),
    [
      'const { getDefaultConfig } = require("expo/metro-config");',
      "",
      "const config = getDefaultConfig(__dirname);",
      `config.watchFolders = [${JSON.stringify(storeDir)}];`,
      "module.exports = config;",
      "",
    ].join("\n"),
  );
  writeFileSync(join(app, "index.js"), entry(names));
}

function exportIos(app: string): BundleRun {
  const cli = join(app, "node_modules", "expo", "bin", "cli");
  const run = spawnSync(
    process.execPath,
    [cli, "export", "--platform", "ios", "--output-dir", join(app, "dist")],
    {
      cwd: app,
      encoding: "utf8",
      env: { ...process.env, CI: "1", EXPO_OFFLINE: "1", EXPO_NO_TELEMETRY: "1" },
    },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  return { ok: run.status === 0, output: `${run.stdout}${run.stderr}` };
}

/**
 * Packs every public Package under `root/packages`, installs each tarball into an app with no
 * screens beside the modules the fixture installs, and bundles the app for iOS with `expo export`.
 */
export function bundleCheck(root: string): BundleRun {
  // The real path: macOS links `/var` to `/private/var`, and Metro compares real paths.
  const app = realpathSync(mkdtempSync(join(tmpdir(), "bundle-check-")));
  try {
    const tarballs = join(app, "tarballs");
    mkdirSync(join(app, "node_modules"), { recursive: true });
    const packed = publicPackages(root).map((dir) => pack(dir, tarballs));
    for (const tarball of packed) {
      install(app, tarball);
    }
    linkFixtureModules(app);
    writeApp(
      app,
      packed.map(({ name }) => name),
    );
    return exportIos(app);
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
}
