# @byarcadia-app/anti-slop

An oxlint JS plugin for the patterns oxlint's built-in rules miss. A Consumer App installs it as a
dev dependency in place of a vendored copy. Foundation lints itself with the same build: the root
`vite.config.ts` loads the package through its `exports`, as a Consumer App does. ADR 0008 records
why it ships as a plugin alone, pinned to one oxlint.

The plugin ships as built JS, never as raw `.ts`: Node does not strip types inside `node_modules`.
The build bundles the vendored upstream code into `dist/index.js`, and `files` lists `dist` and
`upstream/LICENSE`, so upstream's licence ships with its code.

## Setup

1. Install it as an exact dev dependency. An app that runs oxlint itself also installs the exact
   `oxlint` the release names as its peer. An app on Vite+ runs the oxlint inside `vite-plus` and
   installs none; its `vite-plus` must ship the oxlint the peer names.

   ```sh
   pnpm add -D -E @byarcadia-app/anti-slop oxlint@<its peer>
   ```

2. List it in `jsPlugins`, in `.oxlintrc.json` or in the `lint` block of `vite.config.ts`.
3. Turn on each rule the app wants as `anti-slop/<rule>`. A plugin rule has no category, so it stays
   off until the config lists it.

```json
{
  "jsPlugins": ["@byarcadia-app/anti-slop"],
  "rules": {
    "anti-slop/no-module-mocking": "error"
  }
}
```

A repository that is not an Expo app may install it, but nothing is supported for it: a rule
changes only for Consumer Apps.

## Sources

One plugin, named `anti-slop`, holds rules from two sources:

- **Upstream**: rules vendored from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop) into
  `upstream/`, byte for byte, with their tests. `upstream/UPSTREAM.md` records the commit, what it
  takes, what it leaves out and why, and how Foundation's toolchain treats the directory.
  `upstream/LICENSE` is upstream's MIT licence.
- **First-party**: rules in `src/rules/`, with their helpers in `src/shared/`. Most have a
  counterpart in grateful-me-app-v2's own plugin, the app where their bugs first showed.

`src/index.ts` registers both: vendored rules through the `#upstream/*` import, first-party rules
from `./rules/`.

## What is ours

- Everything in `src/`.
- In `upstream/`, only `UPSTREAM.md` and `tsconfig.json`. No other file there is edited.
- In the root `vite.config.ts`, the `fmt.ignorePatterns` entry for `tools/anti-slop/upstream`
  and the override that turns off, for that directory only, the rules upstream's code breaks.
  Ignoring the directory in lint instead would drop its type check.
- For the Gate, in `.ai/`: the `comment-budget` roots in `agentic.config.json`, whose exclude
  pathspec leaves `tools/anti-slop/upstream` out, and the entry in
  `file-size-ratchet.baseline.json` that holds the vendored `shared/dictionary-types.ts` at its
  upstream length.

## Rule policy

- A rule ships when it is generic TypeScript or holds for any byArcadia Expo app. A rule that names
  one app's own components, modules, files or setup stays in that app; ADR 0008 names the ones
  Grateful Me keeps. A rule that needs one file of the app takes its path as an option.
- A first-party rule arrives when a real bug or review finding in Foundation or a Consumer App calls
  for it, written test first.
- Foundation turns each registered rule on at `error` or leaves it off; nothing sits at `warn`. A
  rule with findings goes on in the commit that fixes them, and every `oxlint-disable` carries its
  reason.
- A rule that encodes a Consumer App's own policy ships, but stays off in Foundation. The table
  below says why for each.
- A new upstream rule is measured on Foundation before it is turned on.

## Rules

| rule                                          | source      | reports                                                                                             | in Foundation                                                                      |
| --------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `no-chained-type-assertions`                  | upstream    | `x as A as B` chains, unless every link is `as const`                                               | error                                                                              |
| `no-conditional-empty-object-spread`          | upstream    | a spread that picks between an object and `{}` to omit a field                                      | off: style taste with no class of bug behind it; Grateful Me turns it on           |
| `no-known-value-widening`                     | upstream    | an annotation that widens a known value to `unknown`, `object`, an anonymous object or a dictionary | off: an upstream false positive (`upstream/UPSTREAM.md`)                           |
| `no-module-mocking`                           | upstream    | `vi.mock`, `jest.mock` and their kin                                                                | error                                                                              |
| `no-object-parameters`                        | upstream    | `object` as a parameter type                                                                        | error                                                                              |
| `no-reduce-accumulator-copy`                  | upstream    | copying a reducer's accumulator on every step                                                       | error, beside oxlint's `oxc/no-accumulating-spread`                                |
| `no-reflect-apply`                            | upstream    | `Reflect.apply`                                                                                     | error                                                                              |
| `no-reflect-get`                              | upstream    | `Reflect.get`                                                                                       | error                                                                              |
| `no-runtime-typeof`                           | upstream    | `typeof` narrowing                                                                                  | error, with `allowInTypeGuards`: Foundation parses by hand, inside type predicates |
| `no-shape-in-symbol-names`                    | upstream    | `shape`, in any case, inside a symbol name, except a member read off another value                  | off: naming taste with no class of bug behind it; Grateful Me turns it on          |
| `no-unknown-parameters`                       | upstream    | an `unknown` parameter, except one named `cause` and a type predicate's subject                     | error                                                                              |
| `no-unknown-returns`                          | upstream    | a return type that resolves to `unknown`                                                            | error                                                                              |
| `no-unknown-type-aliases`                     | upstream    | a type alias that resolves to `unknown`                                                             | error                                                                              |
| `no-unsafe-dictionary-type`                   | upstream    | dictionary values typed `unknown`, `any`, `object` or `{}`                                          | error                                                                              |
| `no-widen-then-assert`                        | upstream    | widening a `const`, then asserting it back to a narrower type                                       | error                                                                              |
| `require-safety-comment-for-type-assertion`   | upstream    | a type assertion without a `SAFETY:` comment                                                        | error                                                                              |
| `no-animated-color`                           | first-party | `interpolateColor`, and `backgroundColor` or `borderColor` returned from `useAnimatedStyle`         | error                                                                              |
| `no-animation-callback-without-reduce-motion` | first-party | a Reanimated animation with a completion callback and no inline `reduceMotion`                      | error                                                                              |
| `no-async-transaction-callback`               | first-party | an `async` callback passed to a `transaction()` method                                              | error                                                                              |
| `no-card-spacing-class`                       | first-party | padding, radius, overflow or border-curve classes on HeroUI's `Card`                                | error                                                                              |
| `no-collapsed-list-group-content`             | first-party | collapsing classes on HeroUI's `ListGroup.ItemContent`, and text in the suffix beside it            | error                                                                              |
| `no-cross-platform-branch`                    | first-party | web or android branches, and loading `react-native-web` or `react-dom`                              | off: an iOS-only app's policy, and `payments` handles Android                      |
| `no-database-open-outside-client`             | first-party | opening the app's database outside the file `{ "owner": "src/db/client.ts" }` names                 | error: no Package opens the app's connection (ADR 0010)                            |
| `no-dynamic-class-name`                       | first-party | a class name assembled at runtime                                                                   | error                                                                              |
| `no-dynamic-process-env`                      | first-party | `process.env` read through a computed key, or destructured                                          | error                                                                              |
| `no-glass-view-outside-icon-button`           | first-party | expo-glass-effect's `GlassView`, unless the module is handed on whole                               | error: `ui` renders the module the app hands it                                    |
| `no-hardcoded-jsx-text`                       | first-party | words written straight into JSX children                                                            | error                                                                              |
| `no-heroui-button-outside-button`             | first-party | heroui-native's `Button`                                                                            | error, with a disable comment in the two `ui` files that wrap it                   |
| `no-inline-focus-effect-callback`             | first-party | an inline callback passed to `useFocusEffect`                                                       | error                                                                              |
| `no-live-query`                               | first-party | drizzle's `useLiveQuery`                                                                            | error                                                                              |
| `no-manual-memoization`                       | first-party | `useMemo` and `useCallback`, for an app on the React Compiler                                       | off: `payments` memoizes on purpose, for its effects and its context value         |
| `no-padding-in-class-and-style`               | first-party | the same padding edge set in a class and in `style`                                                 | error                                                                              |
| `no-pressable-around-chip`                    | first-party | a touchable wrapped around HeroUI's `Chip`                                                          | error                                                                              |
| `no-reanimated-run-on`                        | first-party | Reanimated's `runOnJS` and `runOnUI`                                                                | error                                                                              |
| `no-reference-import`                         | first-party | loading code from `references/`                                                                     | error                                                                              |
| `no-shared-value-property-access`             | first-party | `.value` on a shared value                                                                          | error                                                                              |
| `no-stylesheet-create`                        | first-party | `StyleSheet.create`                                                                                 | error                                                                              |
| `no-use-translation-return-type`              | first-party | `ReturnType<typeof useTranslation>`                                                                 | error                                                                              |

Where the rules stop:

- The HeroUI rules on `Card`, `ListGroup` and `Chip` report only a component imported by name from
  `heroui-native`, so an app's own `Card` is never mistaken for it. One reached through a namespace,
  as `HeroUI.Card`, goes unseen.
- `no-glass-view-outside-icon-button` holds Liquid Glass to `ui`. `GlassView` crashes on render on
  iOS 26 betas that ship without the glass API
  ([expo/expo#40911](https://github.com/expo/expo/issues/40911)), and below iOS 26 it draws a
  transparent view. `ui`'s `IconButton` and `GlassChromeDisc` check both gates and draw a fallback,
  so an app renders them and hands `import * as GlassEffect from "expo-glass-effect"` to
  `UiProvider` whole. The rule reports `GlassView` imported by name, read off a namespace or a
  `require`, destructured, rendered as `<GlassEffect.GlassView>`, and re-exported, `export *`
  included. The module bound whole to a name passes until the file reads `GlassView` off it, and
  so does `export * as`. `isLiquidGlassAvailable` passes: `ui`'s `useLiquidGlass` answers the same
  question with Reduce Transparency included.
- `no-heroui-button-outside-button` holds a filled button to `ui`'s `Button`: HeroUI's own, its props
  untouched, with the light haptic every filled button plays on a press. HeroUI's stays silent
  while every other button taps. It reports `Button` in the same forms as the glass rule. `ui`'s
  `button.tsx` and `icon-button.tsx` wrap HeroUI's `Button`, so each turns the rule off on its
  import with the reason beside it.
- Both see a module through `import`, `require` and `await import()` alone, and a rest element
  destructured from it counts as the export. A namespace copied to another name, a destructuring
  assignment such as `({ GlassView } = GlassEffect)`, a `require` wrapped in `as`, or a module read
  inside `import().then()` goes unseen. A local name that shadows a namespace is taken for it.
- `no-pressable-around-chip` reports a `Chip` that is the touchable's direct child, not one behind
  a condition.
- `no-database-open-outside-client` reports `openDatabaseSync`, `openDatabaseAsync` and
  `SQLiteProvider` outside `owner`, a path from the app's root, `src/db/client.ts` by default:
  `"anti-slop/no-database-open-outside-client": ["error", { "owner": "app/db.ts" }]`. It resolves
  `owner` against the directory lint runs in, so an app lints from its root. A namespace import,
  `require`, `import()` and `export *` of the root entry reach every export, so each is reported.
  `deserializeDatabase*` passes: it opens an in-memory database. `withExclusiveTransactionAsync`
  opens a second connection from the owner's own, which no import shows.
- `no-dynamic-process-env` reads `process.env` as written, not through an alias. It assumes no file
  layout: a Consumer App turns it off through `overrides` for files that run in Node, such as
  `app.config.ts`.

## Adding a rule

1. Write the test first, in `src/rules/<rule-name>.test.ts`, with `RuleTester` from
   `oxlint/plugins-dev`. `vitest.setup.ts` wires it to vitest and parses every case as TSX.
2. Write the rule in `src/rules/<rule-name>.ts` with `defineRule` from `@oxlint/plugins`, its export
   typed `Rule`. Helpers shared between rules live in `src/shared/`. A rule that bans one export of
   one module wherever a file reaches it comes from `defineBannedExportRule` in
   `src/shared/banned-export.ts`.
   A rule with an option declares its `schema` and `defaultOptions`, and its row in the table above
   shows how an app sets it.
3. Register it under `<rule-name>` in `src/index.ts`.
4. Run `pnpm build`: Foundation's lint loads the build, not the source.
5. Measure it on Foundation. Turn it on as `anti-slop/<rule-name>` at `error` in the root
   `vite.config.ts` with its findings fixed in the same commit, or leave it off and give the
   reason in the table above.
6. Add a changeset: a new rule is a change a Consumer App can observe.

A guard test fails when a registered rule has no test beside it, and when a vendored rule goes
unregistered.

## Refreshing upstream

A refresh follows the three-way flow of upstream's `skills/install-anti-slop/references/update.md`:

1. Fetch the new upstream commit into a directory outside this repository, never from a Consumer
   App's copy or from `references/`. The base is the commit `upstream/UPSTREAM.md` records.
2. For each vendored file, merge base → incoming into the local copy, for example with
   `git merge-file`. No vendored file differs from its base, so an incoming change applies as it
   stands. A file upstream renames or deletes needs its registration in `src/index.ts` reviewed.
3. Review each rule upstream adds. Take it only with its test, measure it on Foundation, and record
   the decision in `UPSTREAM.md` and in the table above.
4. Run `pnpm check`. When Foundation's lint flags new upstream code, add that rule to the vendored
   override in the root `vite.config.ts` instead of editing the file. When a vendored file grows
   past the Gate's file-size limit, its baseline entry is a decision for the owner, not a split.
5. Rewrite `upstream/UPSTREAM.md` for the new commit: date, what was taken, what was left out, the
   divergences, and the upstream issues still open.

## Versions

`@oxlint/plugins`, the `oxlint` dev dependency and the `oxlint` peer are pinned to the exact oxlint
version that `vite-plus` depends on, and they move with every Vite+ bump; `vite-plus-pins.test.ts`
fails until they match. The JS plugin API is alpha and outside semver, so the peer is exact, and
optional for an app that runs the oxlint inside `vite-plus`. Each Vite+ bump that moves the peer
ships a release, and a Consumer App bumps `oxlint`, or `vite-plus`, and the Tool in one commit. That
makes the release breaking: a minor while the Tool is 0.x, whose changeset opens with **Breaking:**
and shows the old and new peer. `pnpm api-report` fails a peer change that no changeset names.

The Tool imports from oxlint's own packages, never from `vite-plus`, so installing it never pulls
in Foundation's toolchain. Upstream pins an older oxlint; its rules run here on the one Vite+ ships,
and their tests must pass on it.
