import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vite-plus/test";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

/** A route file's source: a screen that renders nothing. */
export const screen = "export default function Screen() {\n  return null;\n}\n";

export type Run = { status: number | null; stdout: string; stderr: string };

export type AppOptions = {
  /** Route files, relative to `routesDir`. */
  routes: string[];
  /** Where the routes live, relative to the app. */
  routesDir?: string;
  /** The expo-router plugin's options in the app config. */
  router?: { root: string };
  /** The app config's `experiments.typedRoutes`. */
  typedRoutes?: boolean;
  /** Whether the app installs `expo` and `expo-router`. */
  installed?: boolean;
};

function installedDir(name: string): string {
  const manifest = findPackageJSON(name, import.meta.url);
  if (manifest === undefined) {
    throw new Error(`${name} is not installed where this test resolves it`);
  }
  return dirname(manifest);
}

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/**
 * A Consumer App in a temporary directory, with the Tool's own `expo` and `expo-router` linked into
 * its `node_modules` as pnpm links an app's dependencies. Node resolves from the links' real paths,
 * in Foundation's store, where pnpm's hoisted packages are reachable too.
 */
export function consumerApp({
  routes,
  routesDir = "src/app",
  router,
  typedRoutes = true,
  installed = true,
}: AppOptions): string {
  // The real path, which the CLI sees as its working directory: macOS links `/var` to `/private/var`.
  const root = realpathSync(mkdtempSync(join(tmpdir(), "byarcadia-route-types-")));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  write(root, "package.json", JSON.stringify({ name: "app", private: true }));
  const plugin = router === undefined ? "expo-router" : ["expo-router", router];
  write(
    root,
    "app.json",
    JSON.stringify({
      expo: { name: "app", slug: "app", plugins: [plugin], experiments: { typedRoutes } },
    }),
  );
  if (installed) {
    mkdirSync(join(root, "node_modules"));
    for (const name of ["expo", "expo-router"]) {
      symlinkSync(installedDir(name), join(root, "node_modules", name), "dir");
    }
  }
  for (const route of routes) {
    write(root, join(routesDir, route), screen);
  }

  return root;
}

/**
 * Runs the CLI in the app, as its `routes:types` script does. pnpm's bin shims set `NODE_PATH` to
 * Foundation's hoisted `node_modules`, which would find `expo` for an app that lacks it, so it goes.
 */
export function runCli(root: string, args: string[] = []): Run {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => name !== "NODE_PATH"),
  );
  const run = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8", env });
  if (run.error !== undefined) {
    throw run.error;
  }
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}

/**
 * The errors `tsc` reports for `source`, type-checked in the app over its route types, under the
 * Expo base a Consumer App extends.
 */
export function typeCheck(root: string, source: string): string[] {
  write(
    root,
    "tsconfig.json",
    JSON.stringify({
      extends: "expo/tsconfig.base",
      compilerOptions: { strict: true },
      include: ["check.ts", ".expo/types/**/*.ts"],
    }),
  );
  write(root, "check.ts", source);
  const tsc = join(installedDir("typescript"), "bin", "tsc");
  const run = spawnSync(process.execPath, [tsc, "-p", root, "--pretty", "false"], {
    encoding: "utf8",
  });
  if (run.error !== undefined) {
    throw run.error;
  }
  return `${run.stdout}${run.stderr}`.split("\n").filter((line) => line.includes("error TS"));
}
