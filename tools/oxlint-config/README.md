# @byarcadia-app/oxlint-config

An oxlint preset for byArcadia's Expo apps: the plugins, the `correctness` and `suspicious`
categories at `error`, and the rules those categories leave at another level. A Consumer App extends
it from its lint config and loads `@byarcadia-app/anti-slop` beside it.

The base settings come from Grateful Me's `.oxlintrc.json` at
`7093192f`,
minus its anti-slop plugin and rules and its `ignorePatterns`. Grateful Me keeps its own copy.

The tarball ships `CHANGELOG.md`, whose **Breaking:** entries say how to migrate between versions.

## Setup

Install it as an exact dev dependency:

```sh
pnpm add -D -E @byarcadia-app/oxlint-config
```

Then extend it from the app's lint config, in one of two setups below. In each, the app's own
`rules` come after the preset and win over it. The package's default export is a config object
authored in TypeScript with oxlint's `defineConfig`, typed as `OxlintConfig`, so a config extends it
with no cast. It ships no JSON file: `.oxlintrc.json` cannot `extends` a package.

### `oxlint.config.mts`

An Expo app's `package.json` sets no `"type": "module"`, and there Node loads an `oxlint.config.ts`
only after a `MODULE_TYPELESS_PACKAGE_JSON` warning on every run, so the config is
`oxlint.config.mts`. An app whose `package.json` sets it may name the file `oxlint.config.ts`.

```ts
// oxlint.config.mts
import oxlintConfig from "@byarcadia-app/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [oxlintConfig],
  jsPlugins: ["@byarcadia-app/anti-slop"],
  rules: {
    "anti-slop/require-safety-comment-for-type-assertion": "error",
  },
  ignorePatterns: ["node_modules", ".expo", "dist", "ios", "android"],
});
```

For the type-aware rules in either setup, install `oxlint-tsgolint` and run
`oxlint --type-aware` in the project-wide lint script. Without the flag, oxlint skips those rules.

### An app on Vite+

oxlint reads `lint` from `vite.config.ts` in place of a config of its own, and `vp lint` and
`vp check` run it. Vite+ ships `tsrs` as the type checker, and `options.typeAware` turns on the
type-aware rules.

```ts
// vite.config.ts
import oxlintConfig from "@byarcadia-app/oxlint-config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  lint: {
    extends: [oxlintConfig],
    jsPlugins: ["@byarcadia-app/anti-slop"],
    rules: {
      "anti-slop/require-safety-comment-for-type-assertion": "error",
    },
    ignorePatterns: ["node_modules", ".expo", "dist", "ios", "android"],
    options: { typeAware: true },
  },
});
```

## What it sets

| setting                                                                                          | why                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugins`                                                                                        | `react`, `typescript`, `unicorn`, `import`, `jsx-a11y`, `oxc`, `vitest`. oxlint joins the plugin lists of a config and what it extends; an app that names none adds oxlint's defaults, which the list already holds.               |
| `categories`                                                                                     | `correctness` and `suspicious` at `error`. An oxlint bump that adds a rule to either fails lint instead of printing a warning.                                                                                                     |
| `reportUnusedDisableDirectives`                                                                  | A disable comment that disables nothing fails.                                                                                                                                                                                     |
| `typescript/no-explicit-any`, `typescript/consistent-type-imports`                               | `any` has to be argued for. The second pairs with `verbatimModuleSyntax` in the app's `tsconfig.json` and fixes itself.                                                                                                            |
| 22 type-aware `typescript/*` rules                                                               | Their categories, `pedantic`, `style`, `restriction` and `nursery`, stay off. Foundation's root `vite.config.ts` runs them too.                                                                                                    |
| `react/no-deriving-state-in-effects`, `react/rule-suppression`                                   | Two React Compiler checks outside the two categories: state an effect derives from props or state, and a React rule disabled where the compiler does not check it itself.                                                          |
| `react/self-closing-comp`                                                                        | An element with no children closes itself.                                                                                                                                                                                         |
| `import/no-cycle`, `import/no-duplicates`                                                        | Modules import each other in one direction only, and each module is imported once per file.                                                                                                                                        |
| `typescript/no-unsafe-assignment`, `-return`, `-argument`, `-call`, `-member-access`             | A value of type `any` flows nowhere unparsed. Off in `*.test.ts(x)` and `test/` files, where vitest's asymmetric matchers (`expect.any`) type as `any`.                                                                            |
| `typescript/no-non-null-assertion`, `typescript/ban-ts-comment`                                  | No `!` and no `@ts-ignore`; the type says what the code does not know.                                                                                                                                                             |
| `typescript/no-unsafe-function-type`, `typescript/consistent-indexed-object-style`               | `Function` is no type, and an index signature is a `Record`.                                                                                                                                                                       |
| `typescript/no-import-type-side-effects`, `typescript/consistent-type-definitions: type`         | An import of types only is `import type`, and a type is a `type` alias, never an `interface`.                                                                                                                                      |
| `unicorn/filename-case`, `react/rules-of-hooks`, `react/jsx-no-constructed-context-values`       | Kebab-case file names, hooks called unconditionally, and a context value that is no new object on each render.                                                                                                                     |
| `max-params: 3`                                                                                  | A fourth parameter is a named type or a function split in two.                                                                                                                                                                     |
| `typescript/no-unsafe-type-assertion` off                                                        | The cast policy is anti-slop's: `require-safety-comment-for-type-assertion` keeps a cast legal when a comment argues for it, which this rule would forbid.                                                                         |
| `typescript/consistent-return` off                                                               | It reports a `switch` that covers every case and an effect that returns early.                                                                                                                                                     |
| `unicorn/no-array-sort`, `unicorn/no-array-reverse` off                                          | Their advice is `toSorted`, which the shipped Hermes lacks, and `toReversed`, which it has but the `lib` ES2022 of a Package does not ([The engine](#the-engine-tosorted-and-lib)). Copy the array, then sort or reverse the copy. |
| `oxc/no-accumulating-spread`                                                                     | A spread of the accumulator copies it on every step of a loop or a `reduce`.                                                                                                                                                       |
| `vitest/valid-expect` with `maxArgs: 2`                                                          | `expect` takes a message as its second argument.                                                                                                                                                                                   |
| `vitest/expect-expect` with `assertFunctionNames`                                                | A test may assert through a helper named `expect…`.                                                                                                                                                                                |
| `vitest/require-mock-type-parameters`, `vitest/no-conditional-expect` off                        | An untyped `vi.fn()` and an `expect` behind a condition are no fault here.                                                                                                                                                         |
| `react/react-in-jsx-scope` off                                                                   | React 19 uses the automatic JSX transform.                                                                                                                                                                                         |
| `import/no-unassigned-import` off                                                                | An Expo app imports some modules for their side effects alone, such as a global stylesheet.                                                                                                                                        |
| `jsx-a11y/anchor-is-valid`, `click-events-have-key-events`, `no-static-element-interactions` off | They check DOM elements and their handlers: an `<a>`'s `href`, a key handler beside `onClick`, a role on a `<div>` that handles one. React Native's components are none of these.                                                  |
| `no-restricted-properties`, `no-restricted-imports`                                              | [The five bans](#the-five-bans) and [`toSorted`](#the-engine-tosorted-and-lib), each with the message the reader sees.                                                                                                             |

The preset lists only a rule whose level it changes, and the test checks that. A rule the categories
already set to `error` stays out, and so does each entry of Grateful Me's that sets oxlint's default:
`pedantic` and `style` off, `typescript/non-nullable-type-assertion-style` off, and the `_` patterns
of `no-unused-vars`, which ignores a name that starts with `_` by default. `no-underscore-dangle`, in
`suspicious`, still reports a variable whose name starts with `_`; a parameter passes.

### The React Compiler's checks

oxlint 1.98.0 reports each kind of React Compiler check as a rule of its own, such as
`react/set-state-in-effect`. Grateful Me's oxlint 1.76.0 reports them under one rule,
`react/react-compiler`. The categories turn on the rules in `correctness` and `suspicious`, and the
preset adds two more that 1.76.0 reports. `react/todo` and `react/unsupported-syntax` stay off: they
report where the compiler skips a component, such as a `try` without `catch` or an `eval`, and 1.76.0
reports neither.

The compiler checks the hooks and dependency rules itself. A comment that disables one of them inside a
component therefore fails under the compiler's own rule for the same fault, such as
`react/exhaustive-effect-dependencies`, `react/memo-dependencies` or `react/hooks`. A comment that names
that rule too passes: `react/rule-suppression` reports neither.

### The `vitest` rules

The two categories turn on the `vitest` rules in them, on imports from `vitest` and from
`vite-plus/test`. Among what they refuse: a test left on `.only` or `.skip`, which a local run
passes; an `expect(…).resolves` or `.rejects` that nobody awaits; a test with no assertion; and a
`toThrow()` that names no error.

## The engine: `toSorted` and `lib`

The preset refuses `toSorted` through `no-restricted-properties`, in every file but `*.test.ts(x)`
and `test/`, which run in Node. The Hermes that React Native 0.88.1 ships,
[`hermes-v260318099.0.5`](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/VM/JSLib/Array.cpp),
defines `toReversed`, `toSpliced`, `with`, `findLast` and `findLastIndex` on `Array.prototype`, and
no `toSorted`, so a call type-checks under `lib` ES2023 and throws on a device. Sort a copy:
`[...items].sort(compare)`. A typed array of that Hermes has no `toReversed`, `toSorted` or `with`
either: all three type-check, and lint refuses `toSorted` alone.

The two levels of `lib`:

| code           | `lib`                                                                                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a Package      | ES2022, with `target` ([ADR 0003](../../docs/adr/0003-es2022-is-the-ceiling.md)): it runs in apps on any Hermes it supports                                                                    |
| a Consumer App | ES2023, as the [Starter's `tsconfig.json`](../../starter/tsconfig.json) sets, since the app knows its Hermes. An app that sets no `lib` inherits `ESNext` with `DOM` from `expo/tsconfig.base` |

## Fixing what the preset reports

| report                                                | fix                                                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `oxc/no-accumulating-spread`                          | push into the accumulator, or use `flatMap`                                                    |
| `vitest/no-focused-tests`, `vitest/no-disabled-tests` | take `.only` or `.skip` off                                                                    |
| `vitest/valid-expect`                                 | `await` or `return` the assertion                                                              |
| `vitest/require-to-throw-message`                     | name the error: `toThrow("a part of its message")` or `toThrow(ErrorClass)`                    |
| `vitest/expect-expect`                                | assert, or name the helper `expect…`. A test that only type-checks asserts with `expectTypeOf` |
| `no-restricted-properties` on `toSorted`              | `[...items].sort(compare)`                                                                     |
| `anti-slop/no-component-as-navigator-function`        | pass a render function, `(props) => <Header {...props} />`                                     |

`antiSlop` names `no-component-as-navigator-function`, so the app takes the `@byarcadia-app/anti-slop`
release that registers it in the same commit: oxlint refuses a config that names a rule its plugin
lacks.

## The five bans

The preset bans what an agent's guides and skills teach and a byArcadia app does another way. Each
ban's message names the way.

| ban                                  | rule                                                                    | instead                                  |
| ------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------- |
| `StyleSheet.create`                  | `no-restricted-properties`                                              | Uniwind `className` with semantic tokens |
| heroui-native's `Button`             | `no-restricted-imports` `paths`                                         | `Button` from `@byarcadia-app/ui`        |
| Reanimated's `runOnJS` and `runOnUI` | `no-restricted-imports` `paths`, one entry each                         | `scheduleOnRN` and `scheduleOnUI`        |
| drizzle's `useLiveQuery`             | `no-restricted-imports` `patterns`, on `drizzle-orm/expo-sqlite`        | the app's TanStack Query hooks           |
| code from `references/`              | `no-restricted-imports` `patterns`, a `regex` on any `references/` path | a copy written again in the app          |

`StyleSheet.absoluteFill` and `StyleSheet.hairlineWidth` stay legal. An import ban reports a named
import, `export { X } from` and `export *`, and refuses `import * as NS` of the module whole. None
sees `require` or `await import()`.

A rule takes one entry, and an app that sets its own `no-restricted-imports` or
`no-restricted-properties`, at the top or in an override, replaces the preset's whole. So the main
export also holds the bans as `importBans()` and `propertyBans()`, for the app to spread into its own
entry. Each call returns new arrays. `propertyBans()` holds the `toSorted` ban too, and
`propertyBans({ runsInNode: true })` leaves it out, for files such as build scripts that run in Node.

The preset's override for test files sets `no-restricted-properties` whole, so an app's own entry at
the top does not reach its tests. An app that bans a property in tests too adds an override for them
that spreads `propertyBans({ runsInNode: true })`.

```ts
// oxlint.config.mts
import oxlintConfig, { importBans, propertyBans } from "@byarcadia-app/oxlint-config";
import { defineConfig } from "oxlint";

const bans = importBans();

export default defineConfig({
  extends: [oxlintConfig],
  rules: {
    "no-restricted-imports": [
      "error",
      { ...bans, paths: [...bans.paths, { name: "lodash", message: "…" }] },
    ],
    "no-restricted-properties": [
      "error",
      ...propertyBans(),
      { object: "Sentry", property: "init", message: "…" },
    ],
  },
  overrides: [
    {
      // The app's own Button, which wraps heroui-native's.
      files: ["src/components/button.tsx"],
      rules: { "no-restricted-imports": ["error", importBans({ wrapsButton: true })] },
    },
  ],
});
```

`importBans({ wrapsButton: true })` leaves out the `Button` ban alone, for the file that wraps
heroui-native's `Button` into the app's own, as `@byarcadia-app/ui` does. An app on the Layers lists
that file in `buttonWrappers` instead ([The Layers](#the-layers-layers)), and its Layer overrides
carry the import bans already.

## What it leaves to the app

- **anti-slop.** `jsPlugins` and the anti-slop rules the app turns on (ADR 0008).
- **`ignorePatterns`, `env` and `settings`.** oxlint's `extends` does not carry them, so the app sets
  its own.
- **When type-aware rules run.** The preset sets no `typeAware` and no `typeCheck`, so a per-file
  lint on edit stays fast; the app passes `--type-aware`, or sets `options.typeAware` on Vite+,
  where it wants them.

## The Layers: `./layers`

[ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md) lays a Consumer App's `src/`
out in Layers that import in one direction. The preset sets no rule for it, since the map of the
Layers is the app's own. `@byarcadia-app/oxlint-config/layers` turns that map into overrides:

```ts
// oxlint.config.mts
import oxlintConfig from "@byarcadia-app/oxlint-config";
import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [oxlintConfig],
  overrides: layerOverrides({
    layers: {
      app: ["modules", "shared", "infra"],
      modules: ["shared", "infra"],
      shared: ["infra"],
      infra: [],
    },
    entered: ["modules", "infra"],
    enteredWhole: [],
    owners: { "react-native-mmkv": "src/infra/storage/" },
    docs: "docs/agents/structure.md",
  }),
});
```

| key              | what it holds                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layers`         | Each Layer of `src/` and what it imports besides itself: a Layer below it, or one folder of the paired Layer, such as `modules/cities`.                                   |
| `entered`        | The Layers whose folders are entered through their own `index.ts`, by `@/` only, such as `modules` and `infra`.                                                           |
| `enteredWhole`   | The Layers entered through one `index.ts` of their own, such as `db` and `config`.                                                                                        |
| `owners`         | A package and the one folder of `src/` that imports it, with its trailing `/`. The folder gets no ban on it, and every other file of `src/` does.                         |
| `docs`           | The doc of the import rules. Every message names it.                                                                                                                      |
| `paired`         | Optional. The Layer whose folders import one another only by a listed pair (`layer`, `pairs`), and the app's lint config (`config`), where a message sends a new pair.    |
| `deepImports`    | Optional. A file that imports past an `index.ts`, and the paths it imports, such as the file that starts Sentry before any other code. An import elsewhere past it fails. |
| `buttonWrappers` | Optional. The files that wrap heroui-native's `Button` into the app's own. Each imports it, and holds every other ban of its Layer.                                       |

A new app sets no `paired`, and one `deepImports` entry: the root layout imports the Sentry init past
`infra/error-reporting/index.ts`, so Sentry starts before any other code. Otherwise its Layers import
by the direction alone until its code needs more. `paired` adds one rule, that a folder of the paired
Layer imports another only by a pair the map lists, and a pair may name the only exports its importer
takes (`{ folder: "today", importNames: ["setChosenDate"] }`).

What the overrides refuse, each with a message that names `docs`:

- A Layer imports a Layer above it, or a Layer its entry in `layers` does not list.
- A path past a folder's `index.ts`, such as `@/modules/cities/lookup`, and one past the `index.ts` of
  an `enteredWhole` Layer. A `deepImports` file takes the paths it lists.
- A relative import that leaves its folder in an entered Layer, from the folder's root or from a topic
  folder inside it, such as `src/modules/playback/search/`. Topic folders go one level deep and import
  each other by `../`. It is refused too when it climbs through a folder it climbs back
  out of, or reaches `src/` or another Layer by a path instead of `@/`.
- A package of `owners` outside its folder.
- The four import bans of [The five bans](#the-five-bans), in every file of every Layer: each
  override replaces the preset's `no-restricted-imports` whole, so it holds them too. A file of
  `buttonWrappers` imports heroui-native's `Button`.
- `export *`, and `export * as name`, in `src/<layer>/<folder>/index.ts` of each `entered` Layer and in
  `src/<layer>/index.ts` of each `enteredWhole` Layer: an `index.ts` another Layer enters through names
  each export. `export { name } from` stays. oxlint's `oxc/no-barrel-file` reports it, with its own
  message.

When two overrides match a file, oxlint keeps the last one's rule whole, so each override holds its
file set's full `no-restricted-imports` rule, and the order of the array is load-bearing. An override
the app adds after `layerOverrides` wins over all of them, so it adds `ownerPatterns(owners, path,
docs)` and `importBans()` to its own rule, such as a Package candidate that imports nothing from the
app:

```ts
import { importBans } from "@byarcadia-app/oxlint-config";
import { layerOverrides, ownerPatterns } from "@byarcadia-app/oxlint-config/layers";

const owners = { "react-native-mmkv": "src/infra/storage/" };
const docs = "docs/agents/structure.md";

const bans = importBans();

// after layerOverrides(...) in `overrides`
const deviceLocation = {
  files: ["src/modules/device-location/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        paths: bans.paths,
        patterns: [
          {
            group: ["@/**"],
            message: `A Package candidate imports nothing from the app (${docs}).`,
          },
          ...ownerPatterns(owners, "src/modules/device-location/", docs),
          ...bans.patterns,
        ],
      },
    ],
  },
};
```

`layerOverrides` throws on a map it cannot read: a paired Layer that `entered` does not name, an
`enteredWhole` Layer that `entered` names too, an `owners` folder outside a Layer, a `deepImports` key
or a `buttonWrappers` entry that names a folder, a `deepImports` path the importer may not import, and a folder of a paired Layer
in a map with no `paired`.

## Versions

The test lints a Consumer App in each setup with the oxlint and `tsrs` that Foundation's Vite+
ships: oxlint 1.98.0 and `tsrs` 7.1.0-rc.5. It type-checks its config in TypeScript
with oxlint's `--type-check`. A TypeScript config needs Node 22.18.0 or later, which strips the
types. An oxlint that lacks a rule the preset names refuses the config with
`Rule '<name>' not found in plugin '<plugin>'`. oxlint 1.76.0 refuses it so: it has no
`react/no-deriving-state-in-effects` and no `react/rule-suppression`.

## A Package candidate: `packageCandidateOverrides`

A Package candidate is a folder of `src/` that imports nothing from the app (foundation ADR 0013): the
app passes what it needs through `create<Name>`. `packageCandidateOverrides` from `./layers` returns
overrides for each folder that refuse `@/…` and any relative path that leaves the folder, and hold the import bans and
`ownerPatterns` too, since they replace the Layers' whole `no-restricted-imports` rule. Put them after
`layerOverrides`.

```ts
import { layerOverrides, packageCandidateOverrides } from "@byarcadia-app/oxlint-config/layers";

const overrides = [
  ...layerOverrides(map),
  ...packageCandidateOverrides({ folders: ["src/modules/print-layout/"], owners, docs }),
];
```

## The anti-slop preset: `./anti-slop`

`antiSlop` returns the `jsPlugins` entry and the `anti-slop/*` rules every Consumer App turns on.
The app passes the owner of the database (`no-database-open-outside-client`) and the files where a
raw color is legal (`no-raw-color` off, as an override).

```ts
import { antiSlop } from "@byarcadia-app/oxlint-config/anti-slop";

const slop = antiSlop({ databaseOwner: "src/db/client.ts", rawColorOff: ["app.config.ts"] });

export default defineConfig({
  extends: [oxlintConfig],
  jsPlugins: slop.jsPlugins,
  rules: { ...slop.rules },
  overrides: [...layers, ...slop.overrides],
});
```

## The folders of `src/`: `folderProblems`

oxlint reads one file at a time and never sees a folder. `folderProblems({ root, crowded })` from
`./testing` reads the folders of `src/modules/`, `src/infra/` and `src/shared/` under `root` and
returns one line for each break of the layout of
[ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md): a folder named for a kind of
file, a folder inside a topic folder, an `index.ts` in a topic folder, a file of `shared/` outside
one, and more than 15 files beside each other, tests aside.

```ts
// folders.test.ts
import { folderProblems } from "@byarcadia-app/oxlint-config/testing";
import { expect, it } from "vitest";

it("lays out src/ by topic", () => {
  expect(folderProblems({ root: import.meta.dirname })).toEqual([]);
});
```

An app with folders it has yet to split lists each with its number of files, such as
`crowded: { "src/modules/report/": 30 }`. The number only goes down: the test fails on one file more,
and on a number that is too high.

An app whose `shared/` still holds files outside a topic folder lists `src/shared/` the same way,
with the number of those files, tests aside: `crowded: { "src/shared/": 12 }`. A topic folder of
`shared/` still holds 15 files at most, or what the app lists for it.

## The routes of `src/app/`: `routeProblems`

A screen of a route with an id whose `dangerouslySingular` ignores the params shows the first screen
for a second id. `routeProblems({ root })` from `./testing` reads each layout of `src/app/` under
`root`, a platform's `_layout.ios.tsx` too, and returns one line for each that gives such a
`dangerouslySingular` to a `Screen` of `Stack`, `Tabs` or `Drawer`.

```ts
// routes.test.ts
import { routeProblems } from "@byarcadia-app/oxlint-config/testing";
import { expect, it } from "vitest";

it("gives each id of a detail route a screen of its own", () => {
  expect(routeProblems({ root: import.meta.dirname })).toEqual([]);
});
```

## The layers test harness: `./testing`

oxlint keeps the last matching override's rule whole, so only a run of the installed oxlint over real
files shows which import an app's config refuses. `lintImports(config, imports)` writes one fixture
file per `file` of `imports`, runs oxlint over them with the `no-restricted-imports` rule of the
config's overrides alone, and returns one verdict per import: `ok` holds when the import is refused
with a message that contains `refused`, or let through when `refused` is absent. An import takes an
optional `name`, for a pair that takes only some names. It runs the app's own `oxlint` peer.

```ts
import { lintImports, type Import } from "@byarcadia-app/oxlint-config/testing";
import { describe, expect, it } from "vitest";

import config from "./oxlint.config.mts";

const imports: readonly Import[] = [
  { file: "src/shared/up.ts", from: "@/app/routes", refused: "src/shared/ imports only" },
  { file: "src/modules/reminder/pair.ts", from: "@/modules/today", name: "setChosenDate" },
];

describe("oxlint.config.mts", () => {
  it.each(lintImports(config, imports).map((verdict) => [verdict.title, verdict] as const))(
    "%s",
    (_title, verdict) => {
      expect(verdict.ok, JSON.stringify(verdict.refusals)).toBe(true);
    },
  );
});
```
