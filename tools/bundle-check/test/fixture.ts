import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

/** The fields of a `package.json` that packing and resolving a Package read. */
export type Manifest = {
  name: string;
  version: string;
  type: "module";
  private?: boolean;
  files: string[];
  main?: string;
  exports: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

export type FixturePackage = {
  /** Its directory under `packages/`. */
  dir: string;
  manifest: Manifest;
  /** Each file beside the manifest, by its path relative to the Package. */
  files: Record<string, string>;
};

/** A workspace root in a temporary directory, removed once the test finishes. */
export function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), "bundle-check-workspace-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

/** Writes a Package under `root/packages/`. */
export function writePackage(root: string, { dir, manifest, files }: FixturePackage): void {
  const packageDir = join(root, "packages", dir);
  for (const [path, content] of Object.entries({
    ...files,
    "package.json": JSON.stringify(manifest),
  })) {
    mkdirSync(dirname(join(packageDir, path)), { recursive: true });
    writeFileSync(join(packageDir, path), content);
  }
}

/** A public Package whose built entry is `entry`, shipped under `dist`. */
export function builtPackage(name: string, entry: string): FixturePackage {
  return {
    dir: name,
    manifest: {
      name: `@fixture/${name}`,
      version: "0.0.0",
      type: "module",
      files: ["dist"],
      exports: { ".": "./dist/index.js", "./package.json": "./package.json" },
    },
    files: { "dist/index.js": entry },
  };
}
