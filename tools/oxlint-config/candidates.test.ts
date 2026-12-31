// A Package candidate's override, and the harness that shows what oxlint refuses under it.
import { describe, expect, it } from "vite-plus/test";

import { layerOverrides, packageCandidateOverrides } from "./src/layers.ts";
import { type Import, lintImports } from "./src/testing.ts";

const owners = { "vendor-sdk": "src/infra/vendor/" };
const docs = "layers.md";

const config = {
  overrides: [
    ...layerOverrides({
      layers: {
        app: ["modules", "infra"],
        modules: ["infra", "modules/cities"],
        infra: [],
      },
      entered: ["modules", "infra"],
      enteredWhole: [],
      paired: {
        layer: "modules",
        pairs: { maps: [{ folder: "cities", importNames: ["lookup"] }] },
        config: "lint.config.mts",
      },
      owners,
      docs,
    }),
    ...packageCandidateOverrides({ folders: ["src/modules/print/"], owners, docs }),
  ],
};

const imports: readonly Import[] = [
  { file: "src/modules/maps/pair.ts", from: "@/modules/cities", name: "lookup" },
  {
    file: "src/modules/maps/named.ts",
    from: "@/modules/cities",
    name: "other",
    refused: "takes only lookup from cities",
  },
  { file: "src/modules/print/app.ts", from: "@/infra/storage", refused: "imports nothing" },
  { file: "src/modules/print/up.ts", from: "../other", refused: "imports nothing" },
  { file: "src/modules/print/sneaky.ts", from: "./sub/../../x", refused: "imports nothing" },
  { file: "src/modules/print/own.ts", from: "./helper" },
  { file: "src/modules/print/page/near.ts", from: "../helper" },
  { file: "src/modules/print/page/near.ts", from: "../margin/inset" },
  { file: "src/modules/print/page/up.ts", from: "../../other", refused: "imports nothing" },
  { file: "src/modules/print/page/up.ts", from: "../../../infra/x", refused: "imports nothing" },
  { file: "src/modules/print/page/up.ts", from: "../a/../../x", refused: "imports nothing" },
  { file: "src/modules/print/page/app.ts", from: "@/infra/storage", refused: "imports nothing" },
  { file: "src/modules/print/page/sdk.ts", from: "vendor-sdk", refused: "imported only in" },
  { file: "src/modules/print/page/deep/up.ts", from: "../inset", refused: "imports nothing" },
  { file: "src/modules/print/sdk.ts", from: "vendor-sdk", refused: "imported only in" },
];

describe("packageCandidateOverrides", () => {
  it("scopes its overrides to each folder and the folders inside it", () => {
    expect(
      packageCandidateOverrides({
        folders: ["src/modules/a/", "src/modules/b/"],
        owners,
        docs,
      }).map((override) => override.files),
    ).toEqual([
      ["src/modules/a/**"],
      ["src/modules/a/*/**/*"],
      ["src/modules/a/*/*/**/*"],
      ["src/modules/b/**"],
      ["src/modules/b/*/**/*"],
      ["src/modules/b/*/*/**/*"],
    ]);
  });

  it("throws on a folder without its trailing /", () => {
    expect(() => packageCandidateOverrides({ folders: ["src/a"], owners, docs })).toThrow(
      "trailing /",
    );
  });

  it("names the docs in its messages", () => {
    const [override] = packageCandidateOverrides({ folders: ["src/modules/a/"], owners, docs });

    expect(JSON.stringify(override)).toContain("(layers.md)");
  });
});

describe("lintImports over the Layers and a Package candidate", () => {
  const verdicts = lintImports(config, imports);

  it.each(verdicts.map((verdict) => [verdict.title, verdict] as const))("%s", (_title, verdict) => {
    expect(verdict.ok, JSON.stringify(verdict.refusals)).toBe(true);
  });

  it("fails an import the entry wrongly expects refused", () => {
    const [verdict] = lintImports(config, [
      { file: "src/modules/print/own.ts", from: "./helper", refused: "anything" },
    ]);

    expect(verdict).toMatchObject({ ok: false });
  });
});
