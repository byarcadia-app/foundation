import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

import { oldestSdkComment, oldestSdkIgnores, starterSdkIgnores } from "#src/catalog-check.ts";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** The fields of a `package.json` the check reads. */
export type ManifestJson = {
  name: string;
  private?: boolean;
  files?: string[];
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

export function writeManifest(root: string, path: string, manifest: ManifestJson): void {
  write(root, path, JSON.stringify({ files: ["CHANGELOG.md"], ...manifest }));
}

function catalogLines(versions: Record<string, string>): string {
  return Object.entries(versions)
    .map(([name, version]) => `  ${name}: ${version}\n`)
    .join("");
}

/** The core that the fixture's vite-plus depends on, as `vite`. */
export const viteCore = "npm:@voidzero-dev/vite-plus-core@1.6.0";

/**
 * The `pnpm-workspace.yaml` with a catalog that holds the oldest-SDK block, then `vite`,
 * `vite-plus` and `others`.
 */
export function workspace(
  others: Record<string, string> = {},
  sdk: Record<string, string[]> = oldestSdkIgnores,
): string {
  const block = catalogLines(Object.fromEntries(Object.keys(sdk).map((name) => [name, "1.2.3"])));
  const rest = catalogLines({ vite: viteCore, "vite-plus": "1.6.0", ...others });
  return `catalog:\n  # ${oldestSdkComment}.\n${block}  # The rest.\n${rest}\npeerDependencyRules: {}\n`;
}

/** The manifest of the vite-plus that `pnpm install` put in the fixture, at `version`. */
export function installedVitePlus(version = "1.6.0"): string {
  return JSON.stringify({
    name: "vite-plus",
    version,
    dependencies: { oxlint: "=1.93.0", vite: viteCore },
  });
}

/** The `.github/dependabot.yml` whose ignore entries are `ignores`, then `starter`, by dependency. */
export function dependabot(
  ignores: Record<string, string[]> = oldestSdkIgnores,
  starter: Record<string, string[]> = starterSdkIgnores,
): string {
  const entries = Object.entries({ ...ignores, ...starter }).map(([name, types]) => {
    const line = `      - dependency-name: "${name}"\n`;
    return types.length === 0
      ? line
      : `${line}        update-types: [${types.map((type) => `"${type}"`).join(", ")}]\n`;
  });
  return `updates:\n  - package-ecosystem: "npm"\n    ignore:\n${entries.join("")}`;
}

/** A repository whose policy holds, removed once the test finishes. */
export function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "catalog-check-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  write(root, "pnpm-workspace.yaml", workspace({ zod: "4.6.7" }));
  write(root, ".github/dependabot.yml", dependabot());
  write(root, "node_modules/vite-plus/package.json", installedVitePlus());
  writeManifest(root, "package.json", {
    name: "root",
    devDependencies: { "vite-plus": "catalog:", zod: "catalog:" },
  });
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    peerDependencies: { zod: "^4.0.0" },
  });
  writeManifest(root, "starter/package.json", {
    name: "@fixture/starter",
    devDependencies: { zod: "catalog:" },
  });
  writeManifest(root, "tools/bundle-check/package.json", {
    name: "@fixture/bundle-check",
    private: true,
    devDependencies: { zod: "catalog:" },
  });
  writeManifest(root, "tools/lint/package.json", {
    name: "@fixture/lint",
    devDependencies: { oxlint: "1.93.0" },
    peerDependencies: { oxlint: "1.93.0" },
  });
  return root;
}
