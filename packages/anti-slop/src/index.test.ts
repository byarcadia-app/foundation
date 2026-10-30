import { existsSync, readdirSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import plugin from "./index.ts";

const vendored = new URL("../upstream/rules/", import.meta.url);

test("names the plugin so its rules read `anti-slop/<rule>`", () => {
  expect(plugin.meta?.name).toBe("anti-slop");
});

test("registers every vendored rule", () => {
  const unregistered = readdirSync(vendored)
    .filter((file) => !file.endsWith(".test.ts"))
    .map((file) => file.replace(/\.ts$/, ""))
    .filter((name) => !Object.hasOwn(plugin.rules, name));

  expect(unregistered).toEqual([]);
});

test("every registered rule has a test beside it", () => {
  const untested = Object.keys(plugin.rules).filter(
    (name) =>
      !existsSync(new URL(`rules/${name}.test.ts`, import.meta.url)) &&
      !existsSync(new URL(`${name}.test.ts`, vendored)),
  );

  expect(untested).toEqual([]);
});
