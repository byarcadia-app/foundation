---
status: accepted
---

# ES2022 is the language ceiling

Packages compile and type-check against ES2022 (`target` and `lib` in `tsconfig.base.json`) because Consumer Apps run on Hermes. A builtin newer than what Hermes ships type-checks and then crashes on a device, so the ceiling is the type checker's job, not the reviewer's.

## Consequences

Lint advice that needs a later level stays off: `unicorn/no-array-sort` and `unicorn/no-array-reverse` point to `toSorted` and `toReversed`, which are ES2023. Raising the ceiling starts with checking what the Hermes version in Consumer Apps supports.

A Consumer App sets `lib` to ES2023 in its own `tsconfig.json`, after `expo/tsconfig.base`, as the Starter does: the Hermes that React Native ships has the ES2023 methods of an array but `toSorted`, which the preset bans, and a typed array has none of the copying ones. The ceiling of a Package stays ES2022. Consumer Apps and Foundation get the same lint offs from `@byarcadia-app/oxlint-config` (`tools/oxlint-config/src/index.ts`), which the root `vite.config.ts` extends.
