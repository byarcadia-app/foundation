---
status: accepted
---

# ES2022 is the language ceiling

Packages compile and type-check against ES2022 (`target` and `lib` in `tsconfig.base.json`) because Consumer Apps run on Hermes. A builtin newer than what Hermes ships type-checks and then crashes on a device, so the ceiling is the type checker's job, not the reviewer's.

## Consequences

Lint advice that needs a later level stays off: `unicorn/no-array-sort` and `unicorn/no-array-reverse` point to `toSorted` and `toReversed`, which are ES2023. Raising the ceiling starts with checking what the Hermes version in Consumer Apps supports.

Consumer Apps get the same ceiling from `@byarcadia-app/tsconfig` (`tools/tsconfig/preset.json`), so a change to it moves that preset and `tsconfig.base.json` together. They and Foundation get the same lint offs from `@byarcadia-app/oxlint-config` (`tools/oxlint-config/preset.json`), which the root `vite.config.ts` extends.
