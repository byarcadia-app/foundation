# @byarcadia-app/anti-slop

An oxlint JS plugin for the patterns oxlint's built-in rules miss. A Consumer App installs it as a
dev dependency in place of a vendored copy.
[ADR 0008](../../docs/adr/0008-anti-slop-ships-as-a-plugin-pinned-to-one-oxlint.md) records why it
ships as a plugin alone, pinned to one oxlint. To change the Tool itself, read [`AGENTS.md`](AGENTS.md).

A Consumer App gets built JS, never raw `.ts`: Node does not strip types inside `node_modules`.
The build bundles the vendored upstream code into `dist/index.js`, and `files` lists `upstream/LICENSE`
beside `dist`, so upstream's licence ships with its code. The tarball also ships `CHANGELOG.md`, whose
**Breaking:** entries say how to migrate between versions.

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
  `max-ternary-depth` follows HumanLayer's rule of the same name (`humanlayer/humanlayer`), under
  the MIT notice in `upstream/LICENSE`.

`src/index.ts` registers both: vendored rules through the `#upstream/*` import, first-party rules
from `./rules/`.

## Rules

| rule                                          | source      | reports                                                                                                               | in Foundation                                                                      |
| --------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `no-chained-type-assertions`                  | upstream    | `x as A as B` chains, unless every link is `as const`                                                                 | error                                                                              |
| `no-module-mocking`                           | upstream    | `vi.mock`, `jest.mock` and their kin                                                                                  | error                                                                              |
| `no-object-parameters`                        | upstream    | `object` as a parameter type                                                                                          | error                                                                              |
| `no-reduce-accumulator-copy`                  | upstream    | copying a reducer's accumulator on every step                                                                         | error, beside oxlint's `oxc/no-accumulating-spread`                                |
| `no-reflect-apply`                            | upstream    | `Reflect.apply`                                                                                                       | error                                                                              |
| `no-reflect-get`                              | upstream    | `Reflect.get`                                                                                                         | error                                                                              |
| `no-runtime-typeof`                           | upstream    | `typeof` narrowing                                                                                                    | error, with `allowInTypeGuards`: Foundation parses by hand, inside type predicates |
| `no-unknown-parameters`                       | upstream    | an `unknown` parameter, except one named `cause` and a type predicate's subject                                       | error                                                                              |
| `no-unknown-returns`                          | upstream    | a return type that resolves to `unknown`                                                                              | error                                                                              |
| `no-unknown-type-aliases`                     | upstream    | a type alias that resolves to `unknown`                                                                               | error                                                                              |
| `no-unsafe-dictionary-type`                   | upstream    | dictionary values typed `unknown`, `any`, `object` or `{}`                                                            | error                                                                              |
| `no-widen-then-assert`                        | upstream    | widening a `const`, then asserting it back to a narrower type                                                         | error                                                                              |
| `require-safety-comment-for-type-assertion`   | upstream    | a type assertion without a `SAFETY:` comment                                                                          | error                                                                              |
| `max-ternary-depth`                           | first-party | a ternary nested past two levels                                                                                      | error                                                                              |
| `no-animated-color`                           | first-party | `interpolateColor`, and `backgroundColor` or `borderColor` returned from `useAnimatedStyle`                           | error                                                                              |
| `no-animation-callback-without-reduce-motion` | first-party | a Reanimated animation with a completion callback and no inline `reduceMotion`                                        | error                                                                              |
| `no-async-transaction-callback`               | first-party | an `async` callback passed to a `transaction()` method                                                                | error                                                                              |
| `no-card-spacing-class`                       | first-party | padding, radius, overflow or border-curve classes on HeroUI's `Card`                                                  | error                                                                              |
| `no-collapsed-list-group-content`             | first-party | collapsing classes on HeroUI's `ListGroup.ItemContent`, and text in the suffix beside it                              | error                                                                              |
| `no-component-as-navigator-function`          | first-party | a component given by name where Expo Router calls a function, such as `screenLayout` or the `header` option           | error                                                                              |
| `no-database-open-outside-client`             | first-party | opening the app's database outside the file `{ "owner": "src/db/client.ts" }` names                                   | error: no Package opens the app's connection (ADR 0010)                            |
| `no-dynamic-class-name`                       | first-party | a class name assembled at runtime                                                                                     | error                                                                              |
| `no-dynamic-process-env`                      | first-party | `process.env` read through a computed key, or destructured                                                            | error                                                                              |
| `no-glass-view-outside-icon-button`           | first-party | expo-glass-effect's `GlassView`, unless the module is handed on whole                                                 | error: `ui` renders the module the app hands it                                    |
| `no-hardcoded-jsx-text`                       | first-party | a string, template or concatenation written into JSX children in braces; text between tags is `react/jsx-no-literals` | error                                                                              |
| `no-inline-focus-effect-callback`             | first-party | an inline callback passed to `useFocusEffect`                                                                         | error                                                                              |
| `no-padding-in-class-and-style`               | first-party | the same padding edge set in a class and in `style`                                                                   | error                                                                              |
| `no-pressable-around-chip`                    | first-party | a touchable wrapped around HeroUI's `Chip`                                                                            | error                                                                              |
| `no-raw-color`                                | first-party | a hex, or `rgb()` and its kin, in a string outside the file `{ "palette": "src/theme/palette.ts" }` names             | error: no Package writes a raw colour                                              |
| `no-shared-value-property-access`             | first-party | `.value` on a shared value                                                                                            | error                                                                              |
| `no-use-translation-return-type`              | first-party | `ReturnType<typeof useTranslation>`                                                                                   | error                                                                              |

Where the rules stop:

- The HeroUI rules on `Card`, `ListGroup` and `Chip` report only a component imported by name from
  `heroui-native`, so an app's own `Card` is never mistaken for it. One reached through a namespace,
  as `HeroUI.Card`, goes unseen.
- `no-glass-view-outside-icon-button` holds Liquid Glass to `ui`. `GlassView` crashes on render on
  iOS 26 betas that ship without the glass API
  ([expo/expo#40911](https://github.com/expo/expo/issues/40911)), and below iOS 26 it draws a
  transparent view. `ui`'s `IconButton`, `CapsuleButton` and `GlassChromeDisc` check both gates
  and draw a fallback, so an app renders them and hands
  `import * as GlassEffect from "expo-glass-effect"` to `UiProvider` whole. The rule reports
  `GlassView` imported by name, read off a namespace or a `require`, destructured, rendered as
  `<GlassEffect.GlassView>`, and re-exported, `export *` included. The module bound whole to a
  name passes until the file reads `GlassView` off it, and so does `export * as`.
  `isLiquidGlassAvailable` passes: `ui`'s `useLiquidGlass` answers the same question with Reduce
  Transparency included.
- `no-glass-view-outside-icon-button` sees a module through `import`, `require` and `await import()`
  alone, and a rest element destructured from it counts as the export. A namespace copied to
  another name, a destructuring assignment such as `({ GlassView } = GlassEffect)`, a `require`
  wrapped in `as`, or a module read inside `import().then()` goes unseen. A local name that shadows
  a namespace is taken for it.
- `no-component-as-navigator-function` covers the `screenLayout` and `layout` props, and the
  `screenLayout`, `header`, `headerTitle`, `headerLeft`, `headerRight` and `headerBackground`
  options. Expo Router calls each, so a component there runs its hooks as the navigator's, and the
  app crashes when their count changes. A component is a PascalCase name, also behind a ternary or
  `??`. A render function, an element, a `SCREAMING_CASE` constant and a member such as
  `Strings.Title` pass.
- An option counts only in a file that imports `expo-router` or `@react-navigation/*`. The `layout`
  prop counts on `Stack`, `Tabs`, `Drawer`, `Navigator` and a navigator the file makes with
  `withLayoutContext` or `create…Navigator`, and on their `.Screen`, `.Group` and `.Navigator`, since
  Reanimated has a `layout` of its own; the `screenLayout` prop counts on any element. A navigator
  made in another file under another name, an options object in a file with no router import, a
  compound part such as `Card.Header` and `memo(Header)` go unseen.
- `no-pressable-around-chip` reports a `Chip` that is the touchable's direct child, not one behind
  a condition.
- `no-database-open-outside-client` reports `openDatabaseSync`, `openDatabaseAsync` and
  `SQLiteProvider` outside `owner`, a path from the app's root, `src/db/client.ts` by default:
  `"anti-slop/no-database-open-outside-client": ["error", { "owner": "app/db.ts" }]`. It resolves
  `owner` against the directory lint runs in, so an app lints from its root. A namespace import,
  `require`, `import()` and `export *` of the root entry reach every export, so each is reported.
  `deserializeDatabase*` passes: it opens an in-memory database. `withExclusiveTransactionAsync`
  opens a second connection from the owner's own, which no import shows.
- `no-raw-color` reads every string and template outside `palette`, so it reports a colour in a
  class such as `bg-[#3c4f76]`, an SVG `fill` and a shadow alike. A hex is `#` and 3, 4, 6 or 8 hex
  digits with no letter or digit touching them, so a string such as `"Order #1234"` reads as one.
  The colour functions are `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`,
  `oklab()` and `oklch()`, in lower case with the bracket right after the name. One whose first
  argument is `var()`, such as `rgba(var(--color-accent), 0.5)`, passes: it reads a token. A string
  gets one report, for its first colour.
- A named colour such as `"white"`, a number, JSX text between tags, a comment and an SVG
  reference such as `url(#fade)` pass. CSS, such
  as the theme in `global.css`, is outside oxlint.
- `no-raw-color` resolves `palette` as `no-database-open-outside-client` resolves `owner`:
  `"anti-slop/no-raw-color": ["error", { "palette": "src/theme/palette.ts" }]`. Without `palette`
  it reports every file. A file that is not app code, such as `app.config.ts` or a test, turns it
  off through `overrides`.
- `max-ternary-depth` counts a chain through a ternary's test and both branches, and through
  parentheses, `as`, `satisfies`, `!` and `<T>`. A ternary inside a call, a function or JSX starts
  its own count.
- `no-dynamic-process-env` reads `process.env` as written, not through an alias. It assumes no file
  layout: a Consumer App turns it off through `overrides` for files that run in Node, such as
  `app.config.ts`.

## Bans oxlint covers

A ban that oxlint expresses is an entry of oxlint's own `no-restricted-properties` or
`no-restricted-imports`, with the message the reader sees. `@byarcadia-app/oxlint-config` ships them,
and its `src/bans.ts` holds their messages: an app gets them from the preset it extends and
from `layerOverrides`, and writes none by hand. Each rule takes one entry, so an app that sets its
own, at the top or in an override, replaces the preset's whole and spreads `importBans()` and
`propertyBans()` into it ([The five bans](../oxlint-config/README.md#the-five-bans)), as Foundation's
root `vite.config.ts` does. `react/jsx-no-literals` has no message and is the app's own. An import
rule reports a named import, `export { X } from` and `export *`, and refuses `import * as NS` of the
module whole. None sees `require` or `await import()`.

```ts
// oxlint.config.mts
import oxlintConfig from "@byarcadia-app/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  // The bans, with their messages.
  extends: [oxlintConfig],
  rules: {
    "react/jsx-no-literals": "error",
  },
});
```

| ban                                                           | native entry                                                                                                                                                                                                         | in an app                                                                                                                              |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `StyleSheet.create`                                           | `no-restricted-properties`                                                                                                                                                                                           | `@byarcadia-app/oxlint-config`'s preset; an app's own entry spreads `propertyBans()`                                                   |
| `toSorted`, which Hermes lacks                                | `no-restricted-properties`, off in test files                                                                                                                                                                        | the preset; an app's own entry spreads `propertyBans()`                                                                                |
| heroui-native's `Button`                                      | `no-restricted-imports` `paths`; `ui`'s two wrappers turn it off                                                                                                                                                     | the preset and `layerOverrides`; an app's wrapper is in `buttonWrappers`, or its own entry spreads `importBans({ wrapsButton: true })` |
| Reanimated's `runOnJS` and `runOnUI`                          | `no-restricted-imports` `paths`, one entry each, for the replacement each names                                                                                                                                      | the preset and `layerOverrides`; an app's own entry spreads `importBans()`                                                             |
| drizzle's `useLiveQuery`                                      | `no-restricted-imports` `patterns` with `importNames`                                                                                                                                                                | the preset and `layerOverrides`; an app's own entry spreads `importBans()`                                                             |
| loading code from `references/`                               | `no-restricted-imports` `patterns` with `regex`                                                                                                                                                                      | the preset and `layerOverrides`; an app's own entry spreads `importBans()`                                                             |
| text between JSX tags                                         | `react/jsx-no-literals`                                                                                                                                                                                              | the app's own config                                                                                                                   |
| `useMemo` and `useCallback`, for an app on the React Compiler | `no-restricted-imports` `paths` on `react` with `importNames: ["useMemo", "useCallback"]`; off in Foundation, whose `payments` memoizes on purpose, and no exemption for a `useCallback` that feeds `useFocusEffect` | the app's own config                                                                                                                   |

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
