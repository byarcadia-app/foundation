import { existsSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import plugin from "./index.ts";

test("names the plugin so its rules read `anti-slop/<rule>`", () => {
  expect(plugin.meta?.name).toBe("anti-slop");
});

test("every registered rule has a test beside it", () => {
  const untested = Object.keys(plugin.rules).filter(
    (name) => !existsSync(new URL(`rules/${name}.test.ts`, import.meta.url)),
  );

  expect(untested).toEqual([]);
});
