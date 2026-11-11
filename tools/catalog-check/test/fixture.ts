import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

import { oldestSdkComment, oldestSdkIgnores } from "#src/catalog-check.ts";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** The fields of a `package.json` the check reads. */
export type ManifestJson = {
  name: string;
  private?: boolean;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

export function writeManifest(root: string, path: string, manifest: ManifestJson): void {
  write(root, path, JSON.stringify(manifest));
}

function catalogLines(versions: Record<string, string>): string {
  return Object.entries(versions)
    .map(([name, version]) => `  ${name}: ${version}\n`)
    .join("");
}

/** The `pnpm-workspace.yaml` with a catalog that holds the oldest-SDK block and `others`. */
export function workspace(others: Record<string, string> = {}, sdk = oldestSdkIgnores): string {
  const block = catalogLines(Object.fromEntries(Object.keys(sdk).map((name) => [name, "1.2.3"])));
  return `catalog:\n  # ${oldestSdkComment}.\n${block}  # The rest.\n${catalogLines(others)}\npeerDependencyRules: {}\n`;
}

/** The `.github/dependabot.yml` whose ignore entries are `ignores`, by dependency. */
export function dependabot(ignores: Record<string, string[]> = oldestSdkIgnores): string {
  const entries = Object.entries(ignores).map(([name, types]) => {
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
  writeManifest(root, "package.json", { name: "root", devDependencies: { zod: "catalog:" } });
  writeManifest(root, "packages/a/package.json", {
    name: "@fixture/a",
    peerDependencies: { zod: "^4.0.0" },
  });
  writeManifest(root, "tools/bundle-check/package.json", {
    name: "@fixture/bundle-check",
    private: true,
    devDependencies: { zod: "catalog:" },
  });
  return root;
}
