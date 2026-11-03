import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vite-plus/test";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

/** A bundle as an app keeps it: nested keys, each leaf the text of one key. */
export type Bundle = { [key: string]: string | Bundle };

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** Writes a bundle under `src/localization`, as `<language>/<namespace>.json`. */
export function bundle(root: string, path: string, keys: Bundle): void {
  write(root, join("src/localization", path), JSON.stringify(keys, null, 2));
}

/** An app in a directory removed once the test finishes, holding the files of `src` by path. */
export function app(src: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "locale-keys-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  write(root, "package.json", JSON.stringify({ name: "example-app" }));
  for (const [path, content] of Object.entries(src)) {
    write(root, join("src", path), content);
  }
  return root;
}

export function run(
  root: string,
  ...args: string[]
): { status: number | null; stdout: string; stderr: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stdout, stderr };
}
