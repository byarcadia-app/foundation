# Vendored from dmmulroy/anti-slop

- Repository: https://github.com/dmmulroy/anti-slop
- Commit: `13909c9e07590f5a85d93c62712259fe14a883f7` (2026-10-13). It is the base for the next
  three-way refresh.
- Licence: MIT. `LICENSE` here is upstream's, copied verbatim.

Two files here are Foundation's own: this one and `tsconfig.json`. Everything else is upstream's.
The refresh steps are in `../README.md`, under Refreshing upstream.

## Taken

Copied byte for byte from upstream's `src/`:

- `rules/`, sixteen rules, each with its RuleTester test: `no-chained-type-assertions`,
  `no-conditional-empty-object-spread`, `no-known-value-widening`, `no-module-mocking`,
  `no-object-parameters`, `no-reduce-accumulator-copy`, `no-reflect-apply`, `no-reflect-get`,
  `no-runtime-typeof`, `no-shape-in-symbol-names`, `no-unknown-parameters`, `no-unknown-returns`,
  `no-unknown-type-aliases`, `no-unsafe-dictionary-type`, `no-widen-then-assert`,
  `require-safety-comment-for-type-assertion`.
- `shared/`, all seven modules.

Three of them stay unregistered, so no config reaches them: `no-conditional-empty-object-spread` and
`no-shape-in-symbol-names` are style and naming taste with no class of bug behind them, and
`no-known-value-widening` has an upstream false positive (Known upstream issues). Their files stay
byte for byte, for the next refresh.

## Left out

- `rules/no-array-filter-map`: its main advice, iterator helpers, is ES2025, above the ES2022
  ceiling of code that runs on Hermes (ADR 0003).
- `rules/require-readable-spacing`, its CLI test and `vendor/eslint-stylistic/`, which only that
  rule uses: blank lines are formatting, and formatting belongs to oxfmt.
- `effect/`: Effect architecture rules, and no Package depends on `effect`.
- `index.ts`: Foundation registers the rules it takes in its own entry point.
- Everything outside `src/`: the README, the install skill and upstream's tooling.

## Local divergences

No vendored file differs from upstream. Foundation registers the rules and treats the directory
differently:

- **Registration**: `../src/index.ts` registers the rules taken, except those three, through
  `#upstream/*` and `definePlugin`. Upstream's `index.ts` uses `eslintCompatPlugin`, which only adds ESLint-style
  `create` methods to `createOnce` rules. oxlint ignores those, and on oxlint 1.88.0 both entry
  points report identical diagnostics.
- **Format**: the root `vite.config.ts` lists it in `fmt.ignorePatterns`.
- **Lint**: an override in the root `vite.config.ts` turns off the rules upstream's code breaks,
  Foundation's own and anti-slop's alike. Every other rule, and the type check, still run here.
- **Type check**: `tsconfig.json` turns off `noUncheckedIndexedAccess` and `isolatedDeclarations`,
  which upstream does not set. ADR 0002's explicit export types bind Foundation's own code; the
  build's declarations cover only the plugin's entry, so no vendored export reaches them.
- **Gate**: the `comment-budget` roots in `.ai/agentic.config.json` leave this directory out, and
  `.ai/file-size-ratchet.baseline.json` holds `shared/dictionary-types.ts` at its 515 lines.
- **Tests**: the RuleTester tests run unchanged in the Tool's vitest project through
  `../vitest.setup.ts`; each test's own `lang: "ts"` overrides that setup's TSX default.
- **Versions**: upstream pins oxlint 1.78.0. Here the rules run on the oxlint Vite+ ships.

## Known upstream issues

- `no-known-value-widening` reports returning an empty-dictionary accumulator through its own
  annotated type, as in `const pins: Pins = {}; …; return pins;` from a function returning `Pins`.
  Upstream's README says such accumulators stay valid. The rule is kept as upstream wrote it; check
  for a fix on each refresh.
