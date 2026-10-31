import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, onTestFinished, test } from "vite-plus/test";

const toolDir = fileURLToPath(new URL(".", import.meta.url));

// The compiler options of `expo/tsconfig.base` at expo 57.0.24, the base a Consumer App lists first.
const expoBase = {
  compilerOptions: {
    allowJs: true,
    esModuleInterop: true,
    jsx: "react-jsx",
    lib: ["DOM", "ESNext"],
    module: "preserve",
    moduleDetection: "force",
    moduleResolution: "bundler",
    customConditions: ["react-native"],
    noEmit: true,
    resolveJsonModule: true,
    skipLibCheck: true,
    target: "ESNext",
  },
};

function tscPath(): string {
  const manifest = findPackageJSON("typescript", import.meta.url);
  if (manifest === undefined) {
    throw new Error("typescript is not installed where this test resolves it");
  }

  return join(dirname(manifest), "bin", "tsc");
}

function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

// A Consumer App that installs the Tool, linked into its `node_modules` as pnpm links it, and
// extends Expo's base, then the preset. It sets nothing else, so every option comes from the two.
function consumerApp(sources: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "byarcadia-tsconfig-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  write(root, "node_modules/expo/tsconfig.base.json", JSON.stringify(expoBase));
  mkdirSync(join(root, "node_modules/@byarcadia-app"));
  symlinkSync(toolDir, join(root, "node_modules/@byarcadia-app/tsconfig"), "dir");
  write(
    root,
    "tsconfig.json",
    JSON.stringify({ extends: ["expo/tsconfig.base", "@byarcadia-app/tsconfig"] }),
  );
  for (const [path, source] of Object.entries(sources)) {
    write(root, join("src", path), source);
  }

  return root;
}

function tsc(root: string, flags: string[]): { status: number | null; output: string } {
  const run = spawnSync(process.execPath, [tscPath(), "-p", root, ...flags], { encoding: "utf8" });
  if (run.error !== undefined) {
    throw run.error;
  }

  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

// The codes `tsc` reports for the app, such as `TS2550`, in the order it reports them.
function errorCodes(sources: Record<string, string>): string[] {
  const { status, output } = tsc(consumerApp(sources), ["--pretty", "false"]);
  const codes = output.match(/(?<=error )TS\d+(?=:)/g) ?? [];
  if (status !== 0 && codes.length === 0) {
    throw new Error(`tsc exited ${String(status)} with no diagnostic:\n${output}`);
  }

  return codes;
}

// The app's configuration as `tsc` resolves it from both bases, as JSON.
function showConfig(): string {
  const { status, output } = tsc(consumerApp({ "index.ts": "export {};\n" }), ["--showConfig"]);
  if (status !== 0) {
    throw new Error(`tsc --showConfig exited ${String(status)}:\n${output}`);
  }

  return output;
}

test("a Consumer App's DOM globals and ES2022 builtins type-check", () => {
  const index =
    'export const host = new URL("https://byarcadia.app").host;\nexport const last = ["a"].at(-1);\n';

  expect(errorCodes({ "index.ts": index })).toEqual([]);
});

test("a builtin past ES2022 fails, although Expo's base allows ESNext", () => {
  const index = "export const sorted = [2, 1].toSorted();\n";

  expect(errorCodes({ "index.ts": index })).toEqual(["TS2550"]);
});

test("a regular expression flag past ES2022 fails", () => {
  const index = "export const letters = /\\p{L}+/v;\n";

  expect(errorCodes({ "index.ts": index })).toEqual(["TS1501"]);
});

test("an index read used without a check fails", () => {
  const index = 'const names: string[] = ["a"];\nexport const length = names[0].length;\n';

  expect(errorCodes({ "index.ts": index })).toEqual(["TS2532"]);
});

test("a type imported without `type` fails", () => {
  const types = "export interface Entry {\n  id: string;\n}\n";
  const index = 'import { Entry } from "./types";\n\nexport const entry: Entry = { id: "a" };\n';

  expect(errorCodes({ "types.ts": types, "index.ts": index })).toEqual(["TS1484"]);
});

test("an implicit `any` fails", () => {
  const index = "export function echo(value) {\n  return value;\n}\n";

  expect(errorCodes({ "index.ts": index })).toEqual(["TS7006"]);
});

test("`strict` is set, which TypeScript before 6.0 leaves off by default", () => {
  const config: unknown = JSON.parse(showConfig());

  expect(config).toHaveProperty(["compilerOptions", "strict"], true);
});

test("which files an app checks, and its `@/` paths, stay the app's to set", () => {
  const config: unknown = JSON.parse(showConfig());

  expect(config).not.toHaveProperty("include");
  expect(config).not.toHaveProperty("exclude");
  expect(config).not.toHaveProperty(["compilerOptions", "paths"]);
  expect(config).not.toHaveProperty(["compilerOptions", "baseUrl"]);
});
