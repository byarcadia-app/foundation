import { describe, expect, it } from "vite-plus/test";

import { antiSlop } from "./src/anti-slop.ts";

describe("antiSlop", () => {
  const preset = antiSlop({ databaseOwner: "src/db/client.ts", rawColorOff: ["app.config.ts"] });

  it("loads the plugin", () => {
    expect(preset.jsPlugins).toEqual(["@byarcadia-app/anti-slop"]);
  });

  it("turns on 30 rules, all of the plugin", () => {
    expect(Object.keys(preset.rules)).toHaveLength(30);
    expect(Object.keys(preset.rules).every((name) => name.startsWith("anti-slop/"))).toBe(true);
  });

  it("hands the app's two options to their rules", () => {
    expect(preset.rules["anti-slop/no-database-open-outside-client"]).toEqual([
      "error",
      { owner: "src/db/client.ts" },
    ]);
    expect(preset.overrides).toEqual([
      { files: ["app.config.ts"], rules: { "anti-slop/no-raw-color": "off" } },
    ]);
  });

  it("adds no override when no file may use a raw color", () => {
    expect(antiSlop({ databaseOwner: "src/db/client.ts", rawColorOff: [] }).overrides).toEqual([]);
  });
});
