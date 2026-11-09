import { globSync } from "node:fs";
import { dirname } from "node:path";

import type { OxlintConfig } from "vite-plus/lint";

type RestrictedImportsRule = Extract<
  NonNullable<NonNullable<OxlintConfig["rules"]>["no-restricted-imports"]>,
  unknown[]
>;

/**
 * The `no-restricted-imports` entry: a module a Package or Tool must reach another way. With
 * `directory`, a file beside the importer is refused through its `imports` alias as well.
 */
export function restrictedImports(directory?: string): RestrictedImportsRule {
  return [
    "error",
    {
      paths: [
        {
          name: "heroui-native",
          importNames: ["Button"],
          message:
            "Import `Button` from `@byarcadia-app/ui` instead. It is HeroUI's own `Button`, its props untouched, with the light haptic every filled button plays on a press; HeroUI's stays silent while every other button taps. An icon-only button is `ui`'s `IconButton`, which plays its own.",
        },
        {
          name: "react-native-reanimated",
          importNames: ["runOnJS"],
          message:
            "`runOnJS` is Reanimated's superseded scheduling API. Use `scheduleOnRN` from `react-native-worklets` instead. Guides and agent skills teach `runOnJS`; translate such code rather than copy it.",
        },
        {
          name: "react-native-reanimated",
          importNames: ["runOnUI"],
          message:
            "`runOnUI` is Reanimated's superseded scheduling API. Use `scheduleOnUI` from `react-native-worklets` instead. Guides and agent skills teach `runOnUI`; translate such code rather than copy it.",
        },
      ],
      patterns: [
        {
          group: ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"],
          importNames: ["useLiveQuery"],
          message:
            "Reactivity here is TanStack Query over Drizzle, not drizzle's `useLiveQuery`. Two reactivity systems over one database keep two caches that disagree, and a screen shows whichever one it happens to read. Read through the app's query hooks instead.",
        },
        {
          regex: "(^|/)references/",
          message:
            "`references/` holds repositories cloned for reading: nothing there is built, linted, type-checked or shipped, and the next sync moves that code without a diff in this repository. Write what you need again here.",
        },
        ...(directory === undefined
          ? []
          : [
              {
                // Gitignore syntax: `\#` is a literal `#`, and `*` stops at `/`.
                group: [`\\#${directory}/*`],
                message:
                  "Import a file beside this one as `./name.ts`, never through its `imports` alias.",
              },
            ]),
      ],
    },
  ];
}

// The directories of code, relative to their Package or Tool: `src`, `src/hooks`, `test`, … The
// alias `#src/*` reaches `src/*`, so a directory's own alias path is `#` and the directory.
const codeDirectories = new Set(
  globSync("{packages,tools,templates}/*/{src,test}/**/*.{ts,tsx}")
    .filter((path) => !path.includes("/upstream/") && !path.includes("/node_modules/"))
    .map((path) => dirname(path).replace(/^[^/]+\/[^/]+\//, "")),
);

/**
 * A file reaches a sibling as `./name.ts`. A pattern knows no file, so each directory of code gets
 * an override that refuses the alias path of its own files; `../` is `import/no-relative-parent-imports`.
 */
export const siblingImportOverrides: NonNullable<OxlintConfig["overrides"]> = [
  ...codeDirectories,
].map((directory) => ({
  files: [`{packages,tools,templates}/*/${directory}/*.{ts,tsx}`],
  rules: { "no-restricted-imports": restrictedImports(directory) },
}));
