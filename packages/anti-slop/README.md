# @byarcadia-app/anti-slop

An oxlint JS plugin for the patterns oxlint's built-in rules miss. Foundation lints itself with it:
the root `vite.config.ts` loads it from source, so lint needs no build first. It stays private until
its own release is decided.

The plugin ships as built JS, never as raw `.ts`: Node does not strip types inside `node_modules`.

## Rule policy

Rules arrive one at a time, each with a test, when real code calls for them. A rule for a pattern
no code has shown yet is not added.

## Adding a rule

1. Write the rule in `src/rules/<rule-name>.ts` with `defineRule` from `@oxlint/plugins`.
2. Test it in `src/rules/<rule-name>.test.ts` with `RuleTester` from `oxlint/plugins-dev`.
   `vitest.setup.ts` already wires it to vitest and parses every case as TSX.
3. Register it under `<rule-name>` in `src/index.ts`, and turn it on as `anti-slop/<rule-name>` in
   the `lint` rules of the root `vite.config.ts`.

A guard test fails when a registered rule has no test beside it.

## Versions

`@oxlint/plugins` and `oxlint` here are pinned to the exact oxlint version that `vite-plus` depends
on, and they move with every Vite+ bump; `vite-plus-pins.test.ts` fails until they match. The JS
plugin API is alpha and outside semver. The Package imports from oxlint's own packages, never from
`vite-plus`, so installing it never pulls in Foundation's toolchain.
