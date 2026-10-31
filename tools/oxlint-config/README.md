# @byarcadia-app/oxlint-config

An oxlint preset for byArcadia's Expo apps: the plugins, the `correctness` and `suspicious`
categories at `error`, and the rules those categories leave at another level. A Consumer App points
its `.oxlintrc.json` at the preset and loads `@byarcadia-app/anti-slop` beside it.

The settings come from Grateful Me's `.oxlintrc.json` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a),
minus its anti-slop plugin and rules and its `ignorePatterns`. Grateful Me keeps its own copy.

## Setup

1. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/oxlint-config
   ```

2. Extend it by path. In `.oxlintrc.json`, `extends` takes a file path relative to the config, not a
   package name. The app's own `rules` come after the preset and win over it.

   ```jsonc
   // .oxlintrc.json
   {
     "extends": ["./node_modules/@byarcadia-app/oxlint-config/preset.json"],
     "jsPlugins": ["@byarcadia-app/anti-slop"],
     "rules": {
       "anti-slop/require-safety-comment-for-type-assertion": "error",
     },
     "ignorePatterns": ["node_modules", ".expo", "dist", "ios", "android"],
   }
   ```

3. For the type-aware rules, install `oxlint-tsgolint` and run `oxlint --type-aware` in the
   project-wide lint script. Without the flag, oxlint skips those rules.

An app on Vite+ configures lint in `vite.config.ts`, and oxlint reads that file in place of
`.oxlintrc.json`, so this setup is for an app that runs oxlint itself.

## What it sets

| setting                                                                                          | why                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugins`                                                                                        | `react`, `typescript`, `unicorn`, `import`, `jsx-a11y`, `oxc`. oxlint joins the plugin lists of a config and what it extends; an app that names none adds oxlint's defaults, which the list already holds.          |
| `categories`                                                                                     | `correctness` and `suspicious` at `error`. An oxlint bump that adds a rule to either fails lint instead of printing a warning. The React Compiler's checks come from them, one rule per category since oxlint 1.79. |
| `reportUnusedDisableDirectives`                                                                  | A disable comment that disables nothing fails.                                                                                                                                                                      |
| `typescript/no-explicit-any`, `typescript/consistent-type-imports`                               | `any` has to be argued for. The second pairs with `verbatimModuleSyntax` from `@byarcadia-app/tsconfig` and fixes itself.                                                                                           |
| 22 type-aware `typescript/*` rules                                                               | Their categories, `pedantic`, `style`, `restriction` and `nursery`, stay off. Foundation's root `vite.config.ts` runs the same 22.                                                                                  |
| `react/self-closing-comp`, `import/no-cycle`, `import/no-duplicates`                             | On, as in Foundation.                                                                                                                                                                                               |
| `typescript/no-unsafe-type-assertion` off                                                        | The cast policy is anti-slop's: `require-safety-comment-for-type-assertion` keeps a cast legal when a comment argues for it, which this rule would forbid.                                                          |
| `typescript/consistent-return` off                                                               | It reports a `switch` that covers every case and an effect that returns early. TypeScript's `noImplicitReturns` is the compiler's version of the check.                                                             |
| `unicorn/no-array-sort`, `unicorn/no-array-reverse` off                                          | Their advice, `toSorted` and `toReversed`, is ES2023, which Hermes lacks; `@byarcadia-app/tsconfig` stops `lib` at ES2022. Copy the array, then sort or reverse the copy.                                           |
| `react/react-in-jsx-scope` off                                                                   | React 19 uses the automatic JSX transform.                                                                                                                                                                          |
| `import/no-unassigned-import` off                                                                | An Expo app imports some modules for their side effects alone, such as a global stylesheet.                                                                                                                         |
| `jsx-a11y/anchor-is-valid`, `click-events-have-key-events`, `no-static-element-interactions` off | They check DOM elements and their handlers: an `<a>`'s `href`, a key handler beside `onClick`, a role on a `<div>` that handles one. React Native's components are none of these.                                   |

A rule the categories already set to `error` stays out of the list. The test checks that each listed
rule changes the level its category gives. Grateful Me's `no-unused-vars` options stay out too:
oxlint already ignores a name that starts with `_`.

## What it leaves to the app

- **anti-slop.** `jsPlugins` and the anti-slop rules the app turns on (ADR 0008).
- **`ignorePatterns`, `env` and `settings`.** oxlint's `extends` does not carry them, so the app sets
  its own.
- **When type-aware rules run.** The preset sets no `typeAware` and no `typeCheck`, so a per-file
  lint on edit stays fast; the app passes `--type-aware` where it wants them.

## Versions

The test lints a Consumer App with the oxlint and `oxlint-tsgolint` that Foundation's Vite+ ships,
1.88.0 and 7.0.2004. An oxlint that lacks a rule the preset names refuses the config with
`Rule '<name>' not found in plugin '<plugin>'`. Grateful Me runs oxlint 1.76.0, which still has
`react/react-compiler` in place of the per-category rules.
