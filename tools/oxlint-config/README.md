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

| setting                                                                                          | why                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugins`                                                                                        | `react`, `typescript`, `unicorn`, `import`, `jsx-a11y`, `oxc`. oxlint joins the plugin lists of a config and what it extends; an app that names none adds oxlint's defaults, which the list already holds. |
| `categories`                                                                                     | `correctness` and `suspicious` at `error`. An oxlint bump that adds a rule to either fails lint instead of printing a warning.                                                                             |
| `reportUnusedDisableDirectives`                                                                  | A disable comment that disables nothing fails.                                                                                                                                                             |
| `typescript/no-explicit-any`, `typescript/consistent-type-imports`                               | `any` has to be argued for. The second pairs with `verbatimModuleSyntax` from `@byarcadia-app/tsconfig` and fixes itself.                                                                                  |
| 22 type-aware `typescript/*` rules                                                               | Their categories, `pedantic`, `style`, `restriction` and `nursery`, stay off. Foundation's root `vite.config.ts` runs them too.                                                                            |
| `react/no-deriving-state-in-effects`, `react/rule-suppression`                                   | Two React Compiler checks outside the two categories: state an effect derives from props or state, and a React rule disabled inside a component.                                                           |
| `react/self-closing-comp`                                                                        | An element with no children closes itself.                                                                                                                                                                 |
| `import/no-cycle`, `import/no-duplicates`                                                        | Modules import each other in one direction only, and each module is imported once per file.                                                                                                                |
| `typescript/no-unsafe-type-assertion` off                                                        | The cast policy is anti-slop's: `require-safety-comment-for-type-assertion` keeps a cast legal when a comment argues for it, which this rule would forbid.                                                 |
| `typescript/consistent-return` off                                                               | It reports a `switch` that covers every case and an effect that returns early.                                                                                                                             |
| `unicorn/no-array-sort`, `unicorn/no-array-reverse` off                                          | Their advice, `toSorted` and `toReversed`, is ES2023, which Hermes lacks; `@byarcadia-app/tsconfig` stops `lib` at ES2022. Copy the array, then sort or reverse the copy.                                  |
| `react/react-in-jsx-scope` off                                                                   | React 19 uses the automatic JSX transform.                                                                                                                                                                 |
| `import/no-unassigned-import` off                                                                | An Expo app imports some modules for their side effects alone, such as a global stylesheet.                                                                                                                |
| `jsx-a11y/anchor-is-valid`, `click-events-have-key-events`, `no-static-element-interactions` off | They check DOM elements and their handlers: an `<a>`'s `href`, a key handler beside `onClick`, a role on a `<div>` that handles one. React Native's components are none of these.                          |

The preset lists only a rule whose level it changes, and the test checks that. A rule the categories
already set to `error` stays out, and so does each entry of Grateful Me's that sets oxlint's default:
`pedantic` and `style` off, `typescript/non-nullable-type-assertion-style` off, and the `_` patterns
of `no-unused-vars`, which ignores a name that starts with `_` by default. `no-underscore-dangle`, in
`suspicious`, still reports a variable whose name starts with `_`; a parameter passes.

### The React Compiler's checks

oxlint 1.88.0 reports each kind of React Compiler check as a rule of its own, such as
`react/set-state-in-effect`. Grateful Me's oxlint 1.76.0 reports them under one rule,
`react/react-compiler`. The categories turn on the rules in `correctness` and `suspicious`, and the
preset adds two more that 1.76.0 reports. `react/todo` and `react/unsupported-syntax` stay off: they
report where the compiler skips a component, such as a `try` without `catch` or an `eval`, and 1.76.0
reports neither.

## What it leaves to the app

- **anti-slop.** `jsPlugins` and the anti-slop rules the app turns on (ADR 0008).
- **`ignorePatterns`, `env` and `settings`.** oxlint's `extends` does not carry them, so the app sets
  its own.
- **When type-aware rules run.** The preset sets no `typeAware` and no `typeCheck`, so a per-file
  lint on edit stays fast; the app passes `--type-aware` where it wants them.

## Versions

The test lints a Consumer App with the oxlint and `oxlint-tsgolint` that Foundation's Vite+ ships,
1.88.0 and 7.0.2004. An oxlint that lacks a rule the preset names refuses the config with
`Rule '<name>' not found in plugin '<plugin>'`. oxlint 1.76.0 refuses it so: it has no
`react/no-deriving-state-in-effects` and no `react/rule-suppression`.
