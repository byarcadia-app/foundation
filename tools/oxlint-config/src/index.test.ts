import { expect, test } from "vite-plus/test";

import preset from "#preset.json" with { type: "json" };

import oxlintConfig from "./index.ts";

test("the typed entry holds exactly the settings of `preset.json`", () => {
  expect(oxlintConfig).toStrictEqual(preset);
});
