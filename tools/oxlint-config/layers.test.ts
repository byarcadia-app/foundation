// What oxlint refuses under the overrides of `layerOverrides`. When two overrides match a file,
// oxlint keeps the last one's rule whole, so only a run of the installed oxlint over real files shows
// which import fails: the generated object alone would not.

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

import type { OxlintOverride } from "oxlint";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { type LayerMap, layerOverrides, ownerPatterns } from "./src/layers.ts";

/** One import of a fixture file; `refused` is a part of the message oxlint refuses it with. */
type Import = {
  readonly file: string;
  readonly from: string;
  /** The name it imports; `value` unless a pair takes only some names. */
  readonly name?: string;
  readonly refused?: string;
};

// A small map of its own, so each test knows every Layer it names.
const map: LayerMap = {
  layers: {
    app: ["modules", "db", "shared", "infra"],
    modules: ["db", "shared", "infra"],
    db: ["infra", "modules/cities"],
    shared: ["infra"],
    infra: [],
  },
  entered: ["modules", "infra"],
  enteredWhole: ["db"],
  paired: {
    layer: "modules",
    pairs: { maps: ["cities", { folder: "sun", importNames: ["sunrise"] }] },
    config: "lint.config.mts",
  },
  deepImports: {
    "src/app/_layout.ts": ["@/infra/vendor/init"],
    "src/app/boot.ts": ["@/db/client"],
    "src/modules/maps/tile/boot.ts": ["@/infra/vendor/init"],
  },
  // The folder inside another comes first, so the generator, not the map, puts it last.
  owners: { "inner-sdk": "src/infra/vendor/inner/", "vendor-sdk": "src/infra/vendor/" },
  docs: "layers.md",
};

// A new app: no paired Layer and no file that imports past an `index.ts`.
const plainMap: LayerMap = {
  layers: { app: ["shared", "infra"], shared: ["infra"], infra: [] },
  entered: ["infra"],
  enteredWhole: [],
  owners: { "vendor-sdk": "src/infra/vendor/" },
  docs: "layers.md",
};

const owned = "vendor-sdk is imported only in src/infra/vendor/";

const whole = "src/db/ is entered through its index.ts: export what you need there";

const rules: Readonly<Record<string, readonly Import[]>> = {
  "the direction of the Layers": [
    { file: "src/shared/up.ts", from: "@/app/routes", refused: "src/shared/ imports only infra" },
    { file: "src/shared/down.ts", from: "@/infra/vendor" },
    { file: "src/infra/up.ts", from: "@/shared/format", refused: "imports no other Layer" },
    { file: "src/app/down.ts", from: "@/db" },
  ],
  "a Module with no pair": [
    { file: "src/modules/solo/pair.ts", from: "@/modules/cities", refused: "pairs with nothing" },
    { file: "src/modules/solo/down.ts", from: "@/db" },
  ],
  "a listed pair": [
    { file: "src/modules/maps/pair.ts", from: "@/modules/cities" },
    {
      file: "src/modules/maps/unlisted.ts",
      from: "@/modules/solo",
      refused: "imports only cities, sun of src/modules/; a new pair is listed in lint.config.mts",
    },
  ],
  "a pair with importNames": [
    { file: "src/modules/maps/named.ts", from: "@/modules/sun", name: "sunrise" },
    {
      file: "src/modules/maps/unnamed.ts",
      from: "@/modules/sun",
      name: "sunset",
      refused: "takes only sunrise from sun",
    },
  ],
  "a Module that a lower Layer imports": [
    { file: "src/modules/cities/up.ts", from: "@/db", refused: "never app, db" },
    { file: "src/modules/cities/down.ts", from: "@/infra/vendor" },
    { file: "src/db/pair.ts", from: "@/modules/cities" },
    { file: "src/db/unlisted.ts", from: "@/modules/sun", refused: "imports only cities of" },
  ],
  "the entry through index.ts": [
    { file: "src/modules/maps/deep.ts", from: "@/modules/cities/lookup", refused: "index.ts" },
    {
      file: "src/modules/maps/unpaired.ts",
      from: "@/modules/solo/lookup",
      refused:
        "index.ts: export what you need there. src/modules/maps/ imports only cities, sun of",
    },
    {
      file: "src/modules/solo/deep.ts",
      from: "@/modules/cities/lookup",
      refused:
        "index.ts: export what you need there. A folder of src/modules/ that lint.config.mts pairs with nothing",
    },
    {
      file: "src/db/deep.ts",
      from: "@/modules/sun/lookup",
      refused: "index.ts: export what you need there. src/db/ imports only cities of",
    },
    { file: "src/shared/deep.ts", from: "@/infra/vendor/init", refused: "index.ts" },
    { file: "src/shared/entry.ts", from: "@/infra/vendor" },
  ],
  "a Layer entered through its own index.ts": [
    { file: "src/app/db.ts", from: "@/db/client", refused: whole },
    { file: "src/app/db.ts", from: "@/db" },
    { file: "src/modules/maps/db.ts", from: "@/db/schema/places", refused: whole },
    { file: "src/modules/maps/db.ts", from: "@/db" },
    { file: "src/modules/solo/db.ts", from: "@/db/client", refused: whole },
    { file: "src/modules/solo/db.ts", from: "@/db" },
    { file: "src/app/_layout.ts", from: "@/db/client", refused: whole },
    { file: "src/app/_layout.ts", from: "@/db" },
    { file: "src/app/boot.ts", from: "@/db/client" },
    { file: "src/app/boot.ts", from: "@/db/schema/places", refused: whole },
    { file: "src/db/own.ts", from: "./client" },
  ],
  "the relative imports": [
    { file: "src/modules/maps/sibling.ts", from: "./pair" },
    { file: "src/modules/maps/climb.ts", from: "../solo", refused: "stays inside its folder" },
    { file: "src/modules/maps/asset.ts", from: "../../../assets/icon.png" },
    { file: "src/modules/maps/fake.ts", from: "./sub/../../solo", refused: "in its plain form" },
    { file: "src/modules/maps/fake.ts", from: ".//../solo", refused: "in its plain form" },
    { file: "src/shared/fake.ts", from: "./a/../../app/routes", refused: "in its plain form" },
    { file: "src/shared/climb.ts", from: "../app/routes", refused: "another Layer through @/" },
    { file: "src/shared/nested/near.ts", from: "../format" },
    { file: "src/app/src.ts", from: "../../src/shared", refused: "from src/ through @/" },
  ],
  "a topic folder": [
    { file: "src/modules/maps/tile/near.ts", from: "../pair" },
    { file: "src/modules/maps/tile/near.ts", from: "../route/line" },
    { file: "src/modules/maps/tile/near.ts", from: "./grid" },
    { file: "src/modules/maps/entry.ts", from: "./tile/grid" },
    { file: "src/modules/solo/tile/near.ts", from: "../route/line" },
    { file: "src/infra/vendor/inner/near.ts", from: "../init" },
    { file: "src/modules/maps/tile/pair.ts", from: "@/modules/cities" },
    { file: "src/modules/maps/tile/asset.ts", from: "../../../../assets/icon.png" },
    {
      file: "src/modules/maps/tile/own.ts",
      from: "@/modules/maps/route/line",
      refused: "index.ts",
    },
    {
      file: "src/modules/maps/tile/up.ts",
      from: "../../cities",
      refused: "stays inside its folder",
    },
    {
      file: "src/modules/maps/tile/up.ts",
      from: "../../solo/x",
      refused: "stays inside its folder",
    },
    {
      file: "src/modules/maps/tile/out.ts",
      from: "../../../infra/vendor/init",
      refused: "stays inside its folder",
    },
    {
      file: "src/modules/solo/tile/out.ts",
      from: "../../../app/routes",
      refused: "stays inside its folder",
    },
    {
      file: "src/infra/vendor/inner/out.ts",
      from: "../../../modules/maps/pair",
      refused: "stays inside its folder",
    },
  ],
  "a folder inside a topic": [
    { file: "src/modules/maps/tile/deep/near.ts", from: "./grid" },
    { file: "src/modules/maps/tile/deep/up.ts", from: "../grid", refused: "one level deep" },
    {
      file: "src/modules/solo/tile/deep/out.ts",
      from: "../../../../infra/vendor/init",
      refused: "one level deep",
    },
  ],
  deepImports: [
    { file: "src/modules/maps/tile/boot.ts", from: "@/infra/vendor/init" },
    { file: "src/modules/maps/tile/boot.ts", from: "../route/line" },
    {
      file: "src/modules/maps/tile/boot.ts",
      from: "../../../infra/vendor/init",
      refused: "stays inside its folder",
    },
    { file: "src/app/_layout.ts", from: "@/infra/vendor/init" },
    { file: "src/app/screen.ts", from: "@/infra/vendor/init", refused: "index.ts" },
  ],
  "owners in a Layer": [
    { file: "src/shared/sdk.ts", from: "vendor-sdk", refused: owned },
    { file: "src/infra/storage/sdk.ts", from: "vendor-sdk/sub", refused: owned },
    { file: "src/shared/package.ts", from: "other-package" },
    { file: "src/shared/package.ts", from: "./vendor-sdk" },
    { file: "src/shared/package.ts", from: "@scope/vendor-sdk" },
  ],
  "owners in a paired Module": [
    { file: "src/modules/maps/sdk.ts", from: "vendor-sdk", refused: owned },
    { file: "src/modules/solo/sdk.ts", from: "vendor-sdk", refused: owned },
    { file: "src/modules/cities/sdk.ts", from: "vendor-sdk", refused: owned },
    { file: "src/modules/maps/package.ts", from: "other-package" },
  ],
  "owners in a file of deepImports": [
    { file: "src/app/_layout.ts", from: "vendor-sdk", refused: owned },
    { file: "src/app/_layout.ts", from: "other-package" },
  ],
  "owners in the owner itself": [
    { file: "src/infra/vendor/client.ts", from: "vendor-sdk" },
    { file: "src/infra/vendor/client.ts", from: "vendor-sdk/sub" },
    {
      file: "src/infra/vendor/client.ts",
      from: "inner-sdk",
      refused: "inner-sdk is imported only in src/infra/vendor/inner/",
    },
    { file: "src/infra/vendor/inner/client.ts", from: "inner-sdk" },
    { file: "src/infra/vendor/inner/client.ts", from: "vendor-sdk" },
  ],
};

// Each Layer imports by the direction alone: no pair, no file past an `index.ts`.
const plainRules: readonly Import[] = [
  { file: "src/app/down.ts", from: "@/shared/format" },
  { file: "src/app/down.ts", from: "@/infra/vendor" },
  { file: "src/shared/up.ts", from: "@/app/routes", refused: "src/shared/ imports only infra" },
  { file: "src/infra/up.ts", from: "@/shared/format", refused: "imports no other Layer" },
  { file: "src/app/deep.ts", from: "@/infra/vendor/init", refused: "index.ts" },
  { file: "src/infra/vendor/sibling.ts", from: "./init" },
  { file: "src/infra/vendor/sibling.ts", from: "vendor-sdk" },
  { file: "src/shared/sdk.ts", from: "vendor-sdk", refused: owned },
];

/** The fields of oxlint's JSON report this test reads. */
type Diagnostic = {
  code: string;
  filename: string;
  help?: string;
  labels: { span: { line: number } }[];
};

function isLabel(value: unknown): value is Diagnostic["labels"][number] {
  return (
    typeof value === "object" &&
    value !== null &&
    "span" in value &&
    typeof value.span === "object" &&
    value.span !== null &&
    "line" in value.span &&
    typeof value.span.line === "number"
  );
}

function isDiagnostic(value: unknown): value is Diagnostic {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string" &&
    "filename" in value &&
    typeof value.filename === "string" &&
    "labels" in value &&
    Array.isArray(value.labels) &&
    value.labels.every(isLabel) &&
    (!("help" in value) || typeof value.help === "string")
  );
}

function isReport(value: unknown): value is { diagnostics: Diagnostic[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "diagnostics" in value &&
    Array.isArray(value.diagnostics) &&
    value.diagnostics.every(isDiagnostic)
  );
}

function parseReport(output: string): Diagnostic[] {
  const report: unknown = JSON.parse(output);

  if (!isReport(report)) {
    throw new Error(`oxlint printed no report:\n${output}`);
  }

  return report.diagnostics;
}

const oxlint = join(import.meta.dirname, "node_modules/.bin/oxlint");

const roots: string[] = [];

/** Writes each of `files` under a new directory and runs oxlint over them once. */
const run = (
  overrides: readonly OxlintOverride[],
  files: Readonly<Record<string, string>>,
): ((file: string, code: string) => Diagnostic[]) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "oxlint-layers-")));
  roots.push(root);
  writeFileSync(join(root, ".oxlintrc.json"), JSON.stringify({ overrides }));

  for (const [file, source] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), source);
  }

  const result = spawnSync(
    oxlint,
    ["-c", ".oxlintrc.json", "--disable-nested-config", "--format", "json", "."],
    { cwd: root, encoding: "utf8" },
  );
  if (result.error !== undefined || result.stdout === "") {
    throw new Error(`oxlint did not run: ${result.error?.message ?? result.stderr}`);
  }

  const diagnostics = parseReport(result.stdout);

  return (file, code) =>
    diagnostics.filter(
      (diagnostic) =>
        diagnostic.code === code && relative(root, resolve(root, diagnostic.filename)) === file,
    );
};

/** Writes each file of `imports`, one import a line, and runs oxlint once over them. */
const lint = (
  overrides: readonly OxlintOverride[],
  imports: readonly Import[],
): ((file: string, line: number) => string[]) => {
  const files = Object.fromEntries(
    [...new Set(imports.map((entry) => entry.file))].map((file) => [
      file,
      imports
        .filter((entry) => entry.file === file)
        .map(
          (entry, index) =>
            `import { ${entry.name ?? "value"} as v${index} } from "${entry.from}";\n`,
        )
        .join(""),
    ]),
  );
  const refusals = run(overrides, files);

  return (file, line) =>
    refusals(file, "eslint(no-restricted-imports)")
      .filter((diagnostic) => diagnostic.labels[0]?.span.line === line)
      .map((diagnostic) => diagnostic.help ?? "");
};

const lineOf = (imports: readonly Import[], entry: Import): number =>
  imports.filter((other) => other.file === entry.file).indexOf(entry) + 1;

const named = (entry: Import): string =>
  `${entry.file} ${entry.refused === undefined ? "imports" : "may not import"} ${entry.name ?? "value"} from ${entry.from}`;

const expectVerdict = (refusals: string[], entry: Import): void => {
  expect(refusals).toEqual(
    entry.refused === undefined ? [] : [expect.stringContaining(entry.refused)],
  );
};

const layerImports = Object.values(rules).flat();
let layerRefusals: ReturnType<typeof lint>;
let plainRefusals: ReturnType<typeof lint>;

beforeAll(() => {
  layerRefusals = lint(layerOverrides(map), layerImports);
  plainRefusals = lint(layerOverrides(plainMap), plainRules);
});

afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe.each(Object.entries(rules))("%s", (_rule, imports) => {
  it.each(imports.map((entry) => [named(entry), entry] as const))("%s", (_name, entry) => {
    expectVerdict(layerRefusals(entry.file, lineOf(layerImports, entry)), entry);
  });
});

describe("a map with no paired Layer and no deepImports", () => {
  it.each(plainRules.map((entry) => [named(entry), entry] as const))("%s", (_name, entry) => {
    expectVerdict(plainRefusals(entry.file, lineOf(plainRules, entry)), entry);
  });

  it("holds no override for a pair", () => {
    expect(layerOverrides(plainMap).map((override) => override.files)).toEqual([
      ["src/app/**"],
      ["src/shared/**"],
      ["src/infra/**"],
      ["src/infra/*/*/**/*"],
      ["src/infra/*/*/*/**/*"],
      ["src/infra/vendor/**"],
      ["src/infra/vendor/*/**/*"],
      ["src/infra/vendor/*/*/**/*"],
      ["src/infra/*/index.ts"],
    ]);
  });

  it("refuses a folder of a paired Layer the map does not have", () => {
    expect(() =>
      layerOverrides({ ...plainMap, layers: { ...plainMap.layers, app: ["modules/cities"] } }),
    ).toThrow("layers names a folder that is no folder of the paired Layer: modules/cities");
  });
});

it("refuses a map whose paired Layer is not entered through index.ts", () => {
  expect(() => layerOverrides({ ...map, entered: ["infra"] })).toThrow("one of entered: modules");
});

it.each(["infra", "other"])(
  "refuses %s in enteredWhole, as entered names it or it is no Layer",
  (layer) => {
    expect(() => layerOverrides({ ...map, enteredWhole: [layer] })).toThrow(
      `enteredWhole names a Layer of the map that entered does not name: ${layer}`,
    );
  },
);

it("refuses a folder in layers that is no folder of the paired Layer", () => {
  expect(() =>
    layerOverrides({ ...map, layers: { ...map.layers, shared: ["infra", "other/cities"] } }),
  ).toThrow("layers names a folder that is no folder of the paired Layer: other/cities");
});

describe("an owner", () => {
  it.each(["src/modules/", "src/other/vendor/"])(
    "refuses %s, which is no folder in a Layer",
    (owner) => {
      expect(() => layerOverrides({ ...map, owners: { "vendor-sdk": owner } })).toThrow(
        `owners names a folder inside a Layer of the map: ${owner}`,
      );
    },
  );

  it("takes a folder inside a Layer", () => {
    expect(() =>
      layerOverrides({ ...map, owners: { "vendor-sdk": "src/modules/maps/" } }),
    ).not.toThrow();
  });
});

describe("a deepImports path", () => {
  const refused: readonly (readonly [string, string])[] = [
    ["src/infra/vendor/up.ts", "@/modules/maps/lookup"],
    ["src/modules/cities/up.ts", "@/db/schema/cities"],
    ["src/modules/maps/unpaired.ts", "@/modules/solo/lookup"],
    ["src/modules/solo/unpaired.ts", "@/modules/cities/lookup"],
    ["src/db/unpaired.ts", "@/modules/sun/lookup"],
    ["src/app/glob.ts", "@/infra/**"],
    ["src/app/climb.ts", "@/infra/vendor/../../app/routes"],
    ["src/app/relative.ts", "../infra/vendor/init"],
  ];
  const taken: readonly (readonly [string, string])[] = [
    ["src/app/_layout.ts", "@/infra/vendor/init"],
    ["src/modules/maps/paired.ts", "@/modules/sun/arc"],
    ["src/modules/maps/own.ts", "@/modules/maps/lookup"],
    ["src/modules/cities/down.ts", "@/infra/vendor/init"],
    ["src/db/paired.ts", "@/modules/cities/lookup"],
    ["src/app/_layout.ts", "@/db/client"],
  ];

  it.each(refused)("refuses %s importing %s", (file, path) => {
    expect(() => layerOverrides({ ...map, deepImports: { [file]: [path] } })).toThrow(
      `deepImports opens ${path} to ${file}`,
    );
  });

  it.each(taken)("lets %s import %s", (file, path) => {
    expect(() => layerOverrides({ ...map, deepImports: { [file]: [path] } })).not.toThrow();
  });

  it("refuses a key that names a folder, whose override would replace those inside it", () => {
    expect(() =>
      layerOverrides({ ...map, deepImports: { "src/infra/": ["@/infra/vendor/init"] } }),
    ).toThrow("deepImports names a file, never a folder: src/infra/");
  });
});

describe("the ban on export *", () => {
  const star = 'export * from "./lookup";\n';
  const sources: Readonly<Record<string, string>> = {
    "src/modules/maps/index.ts": star,
    "src/modules/maps/namespace.ts": star,
    "src/infra/vendor/index.ts": 'export * as vendor from "./lookup";\n',
    "src/db/index.ts": star,
    "src/db/schema/index.ts": star,
    "src/shared/index.ts": star,
    "src/modules/named/index.ts": 'export { lookup } from "./lookup";\n',
    "src/infra/named/index.ts": 'export type { Lookup } from "./lookup";\n',
  };
  const code = "oxc(no-barrel-file)";
  let refused: ReturnType<typeof run>;

  beforeAll(() => {
    refused = run(layerOverrides(map), sources);
  });

  it.each(["src/modules/maps/index.ts", "src/infra/vendor/index.ts", "src/db/index.ts"])(
    "refuses export * in %s, which another Layer enters through",
    (file) => {
      expect(refused(file, code)).toHaveLength(1);
    },
  );

  it.each([
    ["a file of a folder that is no index.ts", "src/modules/maps/namespace.ts"],
    ["an index.ts inside a Layer's folder", "src/db/schema/index.ts"],
    ["an index.ts of a Layer nothing enters", "src/shared/index.ts"],
    ["an export { name } from", "src/modules/named/index.ts"],
    ["an export type { name } from", "src/infra/named/index.ts"],
  ])("lets %s through", (_what, file) => {
    expect(refused(file, code)).toEqual([]);
  });

  it("holds for a map with no paired Layer", () => {
    const plain = run(layerOverrides(plainMap), {
      "src/infra/vendor/index.ts": star,
      "src/shared/index.ts": star,
    });

    expect(plain("src/infra/vendor/index.ts", code)).toHaveLength(1);
    expect(plain("src/shared/index.ts", code)).toEqual([]);
  });
});

describe("ownerPatterns", () => {
  it("bans each package outside its folder, and names the doc", () => {
    expect(
      ownerPatterns({ "vendor-sdk": "src/infra/vendor/" }, "src/shared/", "layers.md"),
    ).toEqual([
      {
        regex: "^vendor-sdk(/|$)",
        message:
          "vendor-sdk is imported only in src/infra/vendor/: take what you need from there (layers.md).",
      },
    ]);
  });

  it("leaves the package to the folder that owns it", () => {
    expect(
      ownerPatterns(
        { "vendor-sdk": "src/infra/vendor/" },
        "src/infra/vendor/client.ts",
        "layers.md",
      ),
    ).toEqual([]);
  });

  it("escapes a dot in the package name", () => {
    expect(ownerPatterns({ "lib.js": "src/infra/lib/" }, "src/shared/", "layers.md")).toEqual([
      expect.objectContaining({ regex: "^lib\\.js(/|$)" }),
    ]);
  });
});
