---
"@byarcadia-app/tsconfig": minor
---

First release. A TypeScript preset for Expo apps that sets `strict`, `noUncheckedIndexedAccess`
and `verbatimModuleSyntax`, and stops `target` and `lib` at ES2022, the ceiling Hermes sets, with
`DOM`. An app lists it after Expo's base: `"extends": ["expo/tsconfig.base", "@byarcadia-app/tsconfig"]`.
`paths`, `include` and `exclude` stay in the app.
