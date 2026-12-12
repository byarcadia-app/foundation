import { globSync } from "node:fs";
import { dirname } from "node:path";

import { importBans } from "@byarcadia-app/oxlint-config";
import type { OxlintConfig } from "vite-plus/lint";

type RestrictedImportsRule = Extract<
  NonNullable<NonNullable<OxlintConfig["rules"]>["no-restricted-imports"]>,
  unknown[]
>;

type PackageSourcePath = {
  name: string;
  message: string;
  allowTypeImports?: boolean;
};

const appOwned = (name: string, owner: string): PackageSourcePath => ({
  name: `@byarcadia-app/${name}`,
  allowTypeImports: true,
  message: `A Package never imports \`${name}\`: ${owner} (ADR 0007). A type import stays legal.`,
});

/** The modules a Package's `src` reaches through the Consumer App's client or callback, never as a value (ADR 0007). */
const packageSourcePaths: PackageSourcePath[] = [
  appOwned("analytics", "the app wires it, and a Package reports through a typed callback."),
  appOwned("error-reporting", "the app wires it, and a Package reports through a typed callback."),
  appOwned("storage", "the app passes its storage in."),
  {
    name: "react-native-purchases",
    allowTypeImports: true,
    message:
      "A Package takes the app's configured `Purchases` client and never imports the SDK as a value (ADR 0007). `src/testing/` imports only types from the native peer it fakes.",
  },
  {
    name: "i18next",
    allowTypeImports: true,
    message:
      "A Package takes the app's i18next instance and never imports the module as a value (ADR 0007).",
  },
  {
    name: "posthog-react-native",
    allowTypeImports: true,
    message:
      "A Package takes the app's configured PostHog client and never imports the SDK as a value (ADR 0007): any value import loads React Native, which a Consumer App's Node test cannot.",
  },
];

/**
 * The `no-restricted-imports` entry: oxlint-config's `importBans()`, and a module a Package or Tool
 * must reach another way. With `directory`, a file beside the importer is refused through its
 * `imports` alias as well. With `packageSource`, the file is a Package's `src`, which also keeps the
 * vendor SDKs the app owns out as values.
 */
export function restrictedImports(
  directory?: string,
  packageSource = false,
): RestrictedImportsRule {
  const bans = importBans();
  return [
    "error",
    {
      paths: [...(packageSource ? packageSourcePaths : []), ...bans.paths],
      patterns: [
        ...bans.patterns,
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

const isSource = (directory: string): boolean =>
  directory === "src" || directory.startsWith("src/");

/**
 * A file reaches a sibling as `./name.ts`. A pattern knows no file, so each directory of code gets
 * an override that refuses the alias path of its own files; `../` is `import/no-relative-parent-imports`.
 * A Package's `src` directories keep the vendor SDK rule as well, because an override replaces the rule.
 */
export const siblingImportOverrides: NonNullable<OxlintConfig["overrides"]> = [
  ...codeDirectories,
].flatMap((directory) =>
  isSource(directory)
    ? [
        {
          files: [`packages/*/${directory}/*.{ts,tsx}`],
          rules: { "no-restricted-imports": restrictedImports(directory, true) },
        },
        {
          files: [`{tools,templates}/*/${directory}/*.{ts,tsx}`],
          rules: { "no-restricted-imports": restrictedImports(directory) },
        },
      ]
    : [
        {
          files: [`{packages,tools,templates}/*/${directory}/*.{ts,tsx}`],
          rules: { "no-restricted-imports": restrictedImports(directory) },
        },
      ],
);
