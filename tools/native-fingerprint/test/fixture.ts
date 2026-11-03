import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vite-plus/test";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

/** A source as Expo's fingerprint returns it. */
export type ExpoSource =
  | { type: "contents"; id: string; contents: string; reasons: string[]; hash: string }
  | { type: "file" | "dir"; filePath: string; reasons: string[]; hash: string | null };

export type AppConfig = { version: string; platforms: string[] };

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function remove(root: string, path: string): void {
  rmSync(join(root, path), { recursive: true });
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), "utf8");
}

// The fake hands back the sources a test wrote, and keeps the options it was called with.
const fakeFingerprint = `const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
exports.DEFAULT_SOURCE_SKIPS = 512;
exports.SourceSkips = { ExpoConfigVersions: 1, PackageJsonScriptsAll: 1024, GitIgnore: 2048 };
exports.createFingerprintAsync = async (root, options) => {
  writeFileSync(join(root, "fingerprint-options.json"), JSON.stringify(options));
  return { hash: "unused", sources: JSON.parse(readFileSync(join(root, "fingerprint-sources.json"), "utf8")) };
};
`;

const fakeConfig = `const { readFileSync } = require("node:fs");
const { join } = require("node:path");
exports.getConfig = (root) => ({ exp: JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo });
`;

export function appConfig(root: string, config: AppConfig): void {
  write(root, "app.json", JSON.stringify({ expo: { name: "Example", ...config } }));
}

export function nativeSources(root: string, sources: ExpoSource[]): void {
  write(root, "fingerprint-sources.json", JSON.stringify(sources));
}

/** The autolinking config of Expo modules, each at a version. */
export function expoModules(modules: Record<string, string>): ExpoSource {
  return {
    type: "contents",
    id: "expoAutolinkingConfig:ios",
    contents: JSON.stringify({
      modules: Object.entries(modules).map(([packageName, packageVersion]) => ({
        packageName,
        packageVersion,
      })),
    }),
    reasons: ["expoAutolinkingIos"],
    hash: "unused",
  };
}

/** An Expo app in a directory removed once the test finishes, whose `expo` is a fake. */
export function app(config: AppConfig = { version: "1.0.0", platforms: ["ios"] }): string {
  const root = mkdtempSync(join(tmpdir(), "native-fingerprint-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  write(root, "package.json", JSON.stringify({ name: "example-app" }));
  write(root, "node_modules/expo/package.json", JSON.stringify({ name: "expo" }));
  write(root, "node_modules/expo/fingerprint.js", fakeFingerprint);
  write(root, "node_modules/expo/config/index.js", fakeConfig);
  appConfig(root, config);
  nativeSources(root, [expoModules({ "expo-haptics": "57.0.1" })]);
  return root;
}

// pnpm's bin shims set `NODE_PATH` to Foundation's hoisted `node_modules`, where `route-types`'s
// `expo` would stand in for an app's, so it goes.
export function run(
  root: string,
  ...args: string[]
): { status: number | null; stdout: string; stderr: string } {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => name !== "NODE_PATH"),
  );
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
    env,
  });
  return { status, stdout, stderr };
}
