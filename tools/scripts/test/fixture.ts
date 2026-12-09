import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vite-plus/test";
import * as z from "zod/mini";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** An app in a directory removed once the test finishes. */
export function app(): string {
  const root = mkdtempSync(join(tmpdir(), "bascripts-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  write(root, "package.json", JSON.stringify({ name: "example-app" }));
  return root;
}

/** An executable Node script at `path` under `root`, standing in for a CLI the app provides. */
export function fakeCli(root: string, path: string, source: string): void {
  write(root, path, `#!/usr/bin/env node\n${source}\n`);
  chmodSync(join(root, path), 0o755);
}

/** Every call a fake made, one `argv` per line of `calls.log` under `root`. */
export function calls(root: string, name: string): string[][] {
  const log = join(root, `${name}.log`);
  if (!existsSync(log)) {
    return [];
  }
  return readFileSync(log, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => z.array(z.string()).parse(JSON.parse(line)));
}

/** The source line of a fake that appends its `argv` to `<name>.log` next to the app. */
export function logCalls(root: string, name: string): string {
  const log = JSON.stringify(join(root, `${name}.log`));
  return `require("node:fs").appendFileSync(${log}, JSON.stringify(process.argv.slice(2)) + "\\n");`;
}

/** A `claude` on the PATH that knows the servers in `known.json` and adds the rest unless it refuses. */
export function fakeClaude(root: string, options: { refuseAdd?: string } = {}): string {
  const known = JSON.stringify(join(root, "known.json"));
  fakeCli(
    root,
    "fake-bin/claude",
    [
      logCalls(root, "claude"),
      'const fs = require("node:fs");',
      `const known = fs.existsSync(${known}) ? JSON.parse(fs.readFileSync(${known}, "utf8")) : [];`,
      "const [, verb, ...rest] = process.argv.slice(2);",
      'if (verb === "get") { process.exit(known.includes(rest[0]) ? 0 : 1); }',
      `if (rest.at(-2) === ${JSON.stringify(options.refuseAdd ?? "")}) { process.exit(1); }`,
      `fs.writeFileSync(${known}, JSON.stringify([...known, rest.at(-2)]));`,
    ].join("\n"),
  );
  return join(root, "fake-bin");
}

/** Runs `bascripts` in `root`, with `CI` unset, `path` ahead of the PATH and `env` over it all. */
export function run(
  root: string,
  args: string[],
  { env = {}, path = "" }: { env?: Record<string, string>; path?: string } = {},
): { status: number | null; stdout: string; stderr: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      CI: "",
      PATH: [path, process.env.PATH].filter(Boolean).join(delimiter),
      ...env,
    },
  });
  return { status, stdout, stderr };
}
