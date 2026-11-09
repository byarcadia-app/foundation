import { existsSync, readdirSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import plugin from "./index.ts";

const vendored = new URL("../upstream/rules/", import.meta.url);

test("names the plugin so its rules read `anti-slop/<rule>`", () => {
  expect(plugin.meta?.name).toBe("anti-slop");
});

// Vendored byte for byte, so the files stay for the next refresh, but Foundation runs none of them.
const leftUnregistered: ReadonlySet<string> = new Set([
  "no-conditional-empty-object-spread",
  "no-known-value-widening",
  "no-shape-in-symbol-names",
]);

test("registers every vendored rule it does not leave out", () => {
  const unregistered = readdirSync(vendored)
    .filter((file) => !file.endsWith(".test.ts"))
    .map((file) => file.replace(/\.ts$/, ""))
    .filter((name) => !leftUnregistered.has(name))
    .filter((name) => !Object.hasOwn(plugin.rules, name));

  expect(unregistered).toEqual([]);
});

test("registers none of the vendored rules it leaves out", () => {
  expect([...leftUnregistered].filter((name) => Object.hasOwn(plugin.rules, name))).toEqual([]);
});

test("every registered rule has a test beside it", () => {
  const untested = Object.keys(plugin.rules).filter(
    (name) =>
      !existsSync(new URL(`rules/${name}.test.ts`, import.meta.url)) &&
      !existsSync(new URL(`${name}.test.ts`, vendored)),
  );

  expect(untested).toEqual([]);
});
