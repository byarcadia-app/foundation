---
status: accepted
---

# Vite+ is the toolchain

Formatting, linting, type checking, tests and packing all come from Vite+ (`vite-plus`, one exact pin), configured in one root `vite.config.ts` plus a `vite.config.ts` per Package for packing and test setup. Foundation already ran the tools Vite+ bundles (oxfmt, oxlint with a type checker, vitest, tsdown). One dependency replaces seven (oxfmt, oxlint, tsgolint, tsdown, vitest, husky, lint-staged). One root config replaces four, and each Package's tsdown and vitest configs become one. The pre-commit hook runs the same type-aware check as CI. The spike in #17 showed the move leaves every packed file byte for byte the same.

## Considered options

- **Separate tools.** This keeps each tool on its own release cadence. It also takes a dependency, a config and a wiring step per tool, plus husky and lint-staged for a pre-commit hook that could not run type-aware rules.
- **A task runner** (Turborepo, Nx, moon, wireit, pnpm's experimental pipeline). Each would duplicate the task graph and cache Vite+ already has, and each adds dependencies that wait out the release-age gate. Root scripts keep fanning out with pnpm's recursive run. When CI time or dependencies between Packages call for a runner, `vp run` comes first, because it adds no dependency.

## Consequences

- One vendor sets the pace of five tools. vite-plus pins its oxlint, oxfmt, tsrs and vitest exactly, so a fix in one of them arrives only with a Vite+ release.
- Vite+ ships about one minor a week, and the seven-day gate (ADR 0004) keeps Foundation one to two weeks behind the latest release.
- One bump moves seven pins in one change: the `vite-plus` and `vite` catalog entries, anti-slop's `@oxlint/plugins`, and the `oxlint` dev dependency and `oxlint` peer of anti-slop and of oxlint-config (ADR 0008). The same change moves the pins of the Starter (ADR 0022): `oxfmt`, `oxlint` and `vitest`. The Starter's `oxlint-tsgolint` follows the peer range of its `oxlint`. anti-slop imports oxlint's own packages, so installing it never pulls in Vite+.
- Dependabot never proposes the `vite` catalog alias, and its `oxlint` can run ahead of the one Vite+ pins. Its grouped pull request stays red on `pnpm catalog-check` until the seven pins match by hand.
- `vp migrate` writes release-age exclusions for Vite+'s packages. They are removed: the gate holds for Vite+ like any dependency.
- Lint and format settings live in the root config, never in a Package; its `fmt` holds the format settings, and its `lint` extends `oxlint-config`. A Package changes them through `overrides` there.
- The type checker is the one Vite+ ships: tsrs, a Rust port of the TypeScript 7 compiler. Vite+ can pin a prerelease of it, so a type error is confirmed with the `tsc` of the `typescript` pin before code changes for it. A Consumer App made from the Starter runs that `tsc`, and tsgolint for its type-aware rules.
- The lint type check replaces `tsc` and checks each file with the options of the tsconfig that includes it. When a Package's tests need other options than its source, its `tsconfig.json` is a solution file over one config for `src` and one that includes only the test files.
- Git hooks go through `core.hooksPath`, which every worktree of a clone shares. Vite+ leaves an existing value alone.
