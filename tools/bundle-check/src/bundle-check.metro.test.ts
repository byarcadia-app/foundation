import { expect, test } from "vite-plus/test";

import { builtPackage, workspace, writePackage } from "#test/fixture.ts";

import { bundleCheck } from "./bundle-check.ts";

test("a Package whose entry imports a peer the fixture installs bundles for iOS", () => {
  const root = workspace();
  const built = builtPackage(
    "platform",
    'import { Platform } from "react-native";\nexport const os = Platform.OS;\n',
  );
  writePackage(root, {
    ...built,
    manifest: { ...built.manifest, peerDependencies: { "react-native": ">=0.88" } },
  });

  expect(bundleCheck(root)).toEqual({ ok: true, output: expect.stringContaining("iOS Bundled") });
});

test("an `exports` that names a file the tarball lacks fails, though the Package's directory has it", () => {
  const root = workspace();
  const built = builtPackage("unshipped", "export const shipped = true;\n");
  writePackage(root, {
    ...built,
    manifest: { ...built.manifest, exports: { ".": "./lib/index.js" } },
    files: { ...built.files, "lib/index.js": "export const shipped = false;\n" },
  });

  expect(bundleCheck(root)).toEqual({
    ok: false,
    output: expect.stringMatching(
      /"exports".*@fixture\/unshipped\/lib\/index\.js.*does not exist/s,
    ),
  });
});

test("an `exports` that names a file the tarball lacks fails, though Metro falls back to a shipped `main`", () => {
  const root = workspace();
  const built = builtPackage("fallback", "export const shipped = true;\n");
  writePackage(root, {
    ...built,
    manifest: { ...built.manifest, main: "./dist/index.js", exports: { ".": "./dist/missing.js" } },
  });

  expect(bundleCheck(root)).toEqual({
    ok: false,
    output: expect.stringMatching(/@fixture\/fallback contains an invalid package\.json/),
  });
});

test("an entry that imports a module the fixture does not install fails, though Foundation installs it", () => {
  const root = workspace();
  writePackage(root, builtPackage("router", 'export { Link } from "expo-router";\n'));

  expect(bundleCheck(root)).toEqual({
    ok: false,
    output: expect.stringMatching(/Unable to resolve module expo-router from .*@fixture\/router/),
  });
});

test("an entry that imports a Node builtin fails", () => {
  const root = workspace();
  writePackage(root, builtPackage("files", 'export { readFileSync } from "node:fs";\n'));

  expect(bundleCheck(root)).toEqual({
    ok: false,
    output: expect.stringContaining("Unable to resolve module node:fs"),
  });
});

test("a private Package is left out", () => {
  const root = workspace();
  writePackage(root, builtPackage("public", "export const shipped = true;\n"));
  const unreleased = builtPackage("unreleased", 'export { Link } from "expo-router";\n');
  writePackage(root, { ...unreleased, manifest: { ...unreleased.manifest, private: true } });

  expect(bundleCheck(root)).toEqual({ ok: true, output: expect.stringContaining("iOS Bundled") });
});

test("a Package whose `exports` has no `.` entry, such as one that ships only agent skills, is left out", () => {
  const root = workspace();
  writePackage(root, builtPackage("public", "export const shipped = true;\n"));
  writePackage(root, {
    dir: "skills-only",
    manifest: {
      name: "@fixture/skills-only",
      version: "0.0.0",
      type: "module",
      files: ["skills"],
      exports: { "./package.json": "./package.json" },
    },
    files: { "skills/rules/SKILL.md": "# rules\n" },
  });

  expect(bundleCheck(root)).toEqual({ ok: true, output: expect.stringContaining("iOS Bundled") });
});
