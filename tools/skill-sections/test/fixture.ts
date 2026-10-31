import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), "utf8");
}

/** An empty directory standing in for the repository, removed once the test finishes. */
export function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "skill-sections-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

/** Writes `.ai/primitives.json` with one Primitive whose docs are `docs`. */
export function primitives(root: string, ...docs: string[]): void {
  write(
    root,
    ".ai/primitives.json",
    JSON.stringify({ version: 1, primitives: [{ id: "fixture", docs }] }),
  );
}
