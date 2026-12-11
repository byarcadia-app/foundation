// The five bans of a byArcadia app, linted by the installed oxlint in a Consumer App: under its
// Layers, outside them, and in an app with no Layers at all.

import { relative, resolve } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { importBans } from "./src/bans.ts";
import type { ImportBansOptions } from "./src/bans.ts";
import { layerOverrides } from "./src/layers.ts";
import type { LayerMap } from "./src/layers.ts";
import { consumerApp, diagnosticsIn, oxlintConfigMts, viteConfig } from "./test/consumer-app.ts";
import type { Setup } from "./test/consumer-app.ts";

type Ban = { readonly file: string; readonly source: string; readonly refused: string };

const importing = (name: string, from: string): string =>
  `import { ${name} } from "${from}";\n\nexport const copy = ${name};\n`;

// Each ban: a file that breaks it, and a part of the message oxlint refuses it with.
const bans: readonly Ban[] = [
  {
    file: "styles.ts",
    source:
      'import { StyleSheet } from "react-native";\n\nexport const styles = StyleSheet.create({ box: { flex: 1 } });\n',
    refused: "Styling is Uniwind `className`",
  },
  {
    file: "heroui-button.ts",
    source: importing("Button", "heroui-native"),
    refused: "Import `Button` from `@byarcadia-app/ui` instead",
  },
  {
    file: "run-on-js.ts",
    source: importing("runOnJS", "react-native-reanimated"),
    refused: "Use `scheduleOnRN` from `react-native-worklets`",
  },
  {
    file: "run-on-ui.ts",
    source: importing("runOnUI", "react-native-reanimated"),
    refused: "Use `scheduleOnUI` from `react-native-worklets`",
  },
  {
    file: "live-query.ts",
    source: importing("useLiveQuery", "drizzle-orm/expo-sqlite"),
    refused: "not drizzle's `useLiveQuery`",
  },
  {
    file: "reference.ts",
    source: importing("value", "references/app/src/value"),
    refused: "`references/` holds repositories cloned for reading",
  },
];

const map: LayerMap = {
  layers: {
    app: ["modules", "shared", "infra"],
    modules: ["shared", "infra"],
    shared: ["infra"],
    infra: [],
  },
  entered: ["modules", "infra"],
  enteredWhole: [],
  paired: { layer: "modules", pairs: { maps: ["cities"] }, config: "oxlint.config.mts" },
  deepImports: { "src/app/boot.ts": ["@/infra/vendor/init"] },
  buttonWrappers: ["src/shared/app-button.ts", "src/app/boot.ts"],
  owners: { "vendor-sdk": "src/infra/vendor/" },
  docs: "layers.md",
};

const layered: Setup = {
  configFile: "oxlint.config.mts",
  config: [
    'import oxlintConfig from "@byarcadia-app/oxlint-config";',
    'import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";',
    'import { defineConfig } from "oxlint";',
    "",
    "export default defineConfig({",
    "  extends: [oxlintConfig],",
    `  overrides: layerOverrides(${JSON.stringify(map)}),`,
    "});",
    "",
  ].join("\n"),
  vitePlus: false,
};

// An app with no Layers that writes both rules itself, and wraps the Button in one file.
const ownEntries: Setup = {
  configFile: "oxlint.config.mts",
  config: [
    'import oxlintConfig, { importBans, propertyBans } from "@byarcadia-app/oxlint-config";',
    'import { defineConfig } from "oxlint";',
    "",
    "const bans = importBans();",
    "",
    "export default defineConfig({",
    "  extends: [oxlintConfig],",
    "  rules: {",
    '    "no-restricted-imports": [',
    '      "error",',
    '      { ...bans, paths: [...bans.paths, { name: "lodash", message: "The app bans lodash." }] },',
    "    ],",
    '    "no-restricted-properties": [',
    '      "error",',
    "      ...propertyBans(),",
    '      { object: "Sentry", property: "init", message: "The app bans Sentry.init." },',
    "    ],",
    "  },",
    "  overrides: [",
    "    {",
    '      files: ["src/app-button.ts"],',
    '      rules: { "no-restricted-imports": ["error", importBans({ wrapsButton: true })] },',
    "    },",
    "  ],",
    "});",
    "",
  ].join("\n"),
  vitePlus: false,
};

/** Each ban's file under each of `folders`. */
const banFiles = (folders: readonly string[]): Record<string, string> =>
  Object.fromEntries(
    folders.flatMap((folder) => bans.map((ban) => [`${folder}${ban.file}`, ban.source])),
  );

/** The one refusal each ban's file under each of `folders` gets. */
const refusals = (folders: readonly string[]): Record<string, unknown[]> =>
  Object.fromEntries(
    folders.flatMap((folder) =>
      bans.map((ban) => [`${folder}${ban.file}`, [expect.stringContaining(ban.refused)]]),
    ),
  );

/** The message of each finding, by the file it is in. */
const lint = (files: Record<string, string>, setup: Setup): Record<string, string[]> => {
  const root = consumerApp(files, setup);
  const found: Record<string, string[]> = {};

  const roots = [...new Set(Object.keys(files).map((file) => file.split("/")[0] ?? file))];

  for (const { filename, message, help } of diagnosticsIn(root, setup, roots)) {
    const file = relative(root, resolve(root, filename));
    found[file] = [...(found[file] ?? []), `${message} ${help ?? ""}`];
  }

  return found;
};

describe("an app on the Layers", () => {
  // Each kind of override: a Layer, a folder of the paired Layer with a pair and one with none, an
  // owner's folder; and a folder outside the Layers.
  const folders = [
    "src/app/",
    "src/shared/",
    "src/modules/maps/",
    "src/modules/solo/",
    "src/infra/vendor/",
    "scripts/",
  ];

  it("refuses each ban under each Layer's override and outside them", () => {
    expect(lint(banFiles(folders), layered)).toEqual(refusals(folders));
  });

  it("lets a wrapper of buttonWrappers import the Button, and holds the rest of its rule", () => {
    const wrapper = [
      'import { Button } from "heroui-native";',
      'import { runOnJS } from "react-native-reanimated";',
      'import { routes } from "@/app/routes";',
      "",
      "export const copy = [Button, runOnJS, routes];",
      "",
    ].join("\n");
    const boot = [
      'import { Button } from "heroui-native";',
      'import { init } from "@/infra/vendor/init";',
      'import { useLiveQuery } from "drizzle-orm/expo-sqlite";',
      "",
      "export const copy = [Button, init, useLiveQuery];",
      "",
    ].join("\n");

    expect(lint({ "src/shared/app-button.ts": wrapper, "src/app/boot.ts": boot }, layered)).toEqual(
      {
        "src/shared/app-button.ts": [
          expect.stringContaining("`runOnJS` is Reanimated's"),
          expect.stringContaining("src/shared/ imports only infra"),
        ],
        "src/app/boot.ts": [expect.stringContaining("not drizzle's `useLiveQuery`")],
      },
    );
  });
});

describe("an app with no Layers", () => {
  it.each([
    ["oxlint.config.mts", oxlintConfigMts],
    ["Vite+", viteConfig],
  ])("refuses each ban through the preset alone, in %s", (_name, setup) => {
    expect(lint(banFiles(["src/"]), setup)).toEqual(refusals(["src/"]));
  });

  it("refuses each ban beside its own entries, which spread the exports", () => {
    const own = {
      "src/lodash.ts": importing("chunk", "lodash"),
      "src/sentry.ts": 'import * as Sentry from "@sentry/react-native";\n\nSentry.init({});\n',
      "src/app-button.ts": importing("Button", "heroui-native"),
    };

    expect(lint({ ...banFiles(["src/"]), ...own }, ownEntries)).toEqual({
      ...refusals(["src/"]),
      "src/lodash.ts": [expect.stringContaining("The app bans lodash.")],
      "src/sentry.ts": [expect.stringContaining("The app bans Sentry.init.")],
    });
  });
});

const pathNames = (options?: ImportBansOptions): string[] =>
  importBans(options).paths.map((path) => `${path.name} ${String(path.importNames)}`);

describe("importBans", () => {
  it("leaves the Button to a file that wraps it, and only the Button", () => {
    expect(pathNames({ wrapsButton: true })).toEqual(
      pathNames().filter((name) => name !== "heroui-native Button"),
    );
  });

  it("returns new arrays on each call, for an app to change its own", () => {
    expect(importBans().paths).not.toBe(importBans().paths);
  });
});

describe("a buttonWrappers file", () => {
  it.each([
    ["src/shared/", "buttonWrappers names a file, never a folder: src/shared/"],
    ["src/shared/*.tsx", "buttonWrappers names its path plainly from the root: src/shared/*.tsx"],
  ])("refuses %s", (file, error) => {
    expect(() => layerOverrides({ ...map, buttonWrappers: [file] })).toThrow(error);
  });
});
