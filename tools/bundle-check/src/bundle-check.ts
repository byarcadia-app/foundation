import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { listUnits, readManifest } from "@byarcadia-app/tool-shared/units";
import * as z from "zod/mini";

/** The Tool's directory: the app installs each of its devDependencies, as pnpm linked them here. */
const toolDir = fileURLToPath(new URL("../", import.meta.url));

/** Foundation's `node_modules`, which holds the real paths of the links. Metro watches it. */
const foundationModules = join(toolDir, "..", "..", "node_modules");

export type BundleRun = {
  /** Whether `expo export` bundled the app. */
  ok: boolean;
  /** What `expo export` printed, stdout then stderr. */
  output: string;
};

const manifestSchema = z.object({
  private: z.optional(z.boolean()),
  exports: z.optional(z.record(z.string(), z.unknown())),
});

const toolManifestSchema = z.object({ devDependencies: z.record(z.string(), z.string()) });

/** What `pnpm pack --json` prints: the Package's name and the tarball's path. */
const packedSchema = z.object({ name: z.string(), filename: z.string() });

type Packed = z.infer<typeof packedSchema>;

/**
 * The directories under `root/packages` whose Package is not private and has code to import: an
 * `exports` with no `.` entry, as a Package that ships only agent skills has, gives the app nothing.
 */
function publicPackages(root: string): string[] {
  return listUnits(manifestSchema, root, ["packages"])
    .filter(({ manifest }) => manifest.private !== true)
    .filter(({ manifest }) => manifest.exports === undefined || "." in manifest.exports)
    .map(({ dir }) => join(root, dir));
}

/** Packs the Package in `dir` into `destination` with `pnpm pack`, as the release packs it. */
function pack(dir: string, destination: string): Packed {
  const json = execFileSync("pnpm", ["pack", "--json", "--pack-destination", destination], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return packedSchema.parse(JSON.parse(json));
}

/** Unpacks a tarball where an install puts it, without fetching its `dependencies`. */
function unpack(app: string, { name, filename }: Packed): void {
  const target = join(app, "node_modules", name);
  mkdirSync(target, { recursive: true });
  execFileSync("tar", ["-xzf", filename, "-C", target, "--strip-components=1"]);
}

/**
 * Links each module the fixture installs into the app, as pnpm links an app's dependencies. A
 * `workspace:` one is shared code the Tool runs on Node, which the app never imports.
 */
function linkFixtureModules(app: string): void {
  const { devDependencies } = readManifest(toolManifestSchema, toolDir);
  const installed = Object.entries(devDependencies)
    .filter(([, version]) => !version.startsWith("workspace:"))
    .map(([name]) => name);
  for (const name of installed) {
    const link = join(app, "node_modules", name);
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(realpathSync(join(toolDir, "node_modules", name)), link, "dir");
  }
}

/** The app's entry: it imports every Package and registers a root component that renders nothing. */
function entrySource(names: string[]): string {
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
      `config.watchFolders = [${JSON.stringify(foundationModules)}];`,
      "module.exports = config;",
      "",
    ].join("\n"),
  );
  writeFileSync(join(app, "index.js"), entrySource(names));
}

/**
 * Whether Metro warned that a packed Package's `exports` names a file that does not exist. Metro
 * then falls back to the Package's `main`, so a Package with one still bundles.
 */
function hasBrokenExports(output: string, app: string, names: string[]): boolean {
  return names.some((name) =>
    output.includes(
      `The package ${join(app, "node_modules", name)} contains an invalid package.json configuration`,
    ),
  );
}

function exportIos(app: string, names: string[]): BundleRun {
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
  const output = `${run.stdout}${run.stderr}`;
  return { ok: run.status === 0 && !hasBrokenExports(output, app, names), output };
}

/**
 * Packs every public Package under `root/packages`, unpacks each tarball into an app with no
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
      unpack(app, tarball);
    }
    linkFixtureModules(app);
    const names = packed.map(({ name }) => name);
    writeApp(app, names);
    return exportIos(app, names);
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
}
