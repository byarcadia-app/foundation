import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** A directory standing in for the repository, with a Package per name, removed once the test finishes. */
export function repository(...packages: string[]): string {
  const root = mkdtempSync(join(tmpdir(), "adr-consequences-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  for (const name of packages) {
    write(root, `packages/${name}/package.json`, JSON.stringify({ name: `@fixture/${name}` }));
  }
  return root;
}

/** The line of an `adr` record that holds the first of its Consequences bullets. */
export const FIRST_BULLET = 11;

/** A decision record whose Consequences hold `bullets`, one line each. */
export function adr(...bullets: string[]): string {
  return [
    "---",
    "status: accepted",
    "---",
    "",
    "# A decision",
    "",
    "The decision.",
    "",
    "## Consequences",
    "",
    ...bullets.map((bullet) => `- ${bullet}`),
    "",
  ].join("\n");
}
