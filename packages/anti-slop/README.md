# @byarcadia-app/anti-slop

An oxlint JS plugin for the patterns oxlint's built-in rules miss. Foundation lints itself with it:
`.oxlintrc.json` loads the built plugin from `dist`, and `pnpm lint` builds it first. It stays
private until its own release is decided.

The plugin ships as built JS, never as raw `.ts`: Node does not strip types inside `node_modules`.

## Rule policy

Rules arrive one at a time, each with a test, when real code calls for them. A rule for a pattern
no code has shown yet is not added.

## Adding a rule

1. Write the rule in `src/rules/<rule-name>.ts` with `defineRule` from `@oxlint/plugins`.
2. Test it in `src/rules/<rule-name>.test.ts` with `RuleTester` from `oxlint/plugins-dev`.
   `vitest.setup.ts` already wires it to vitest and parses every case as TSX.
3. Register it under `<rule-name>` in `src/index.ts`, and turn it on as `anti-slop/<rule-name>` in
   `.oxlintrc.json`.

A guard test fails when a registered rule has no test beside it.

## Versions

`@oxlint/plugins` here and `oxlint` at the root are pinned to the same exact version. The JS plugin
API is alpha and outside semver, so bump them together.
