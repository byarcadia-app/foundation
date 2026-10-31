# @byarcadia-app/tsconfig

A TypeScript preset for byArcadia's Expo apps: `strict`, `noUncheckedIndexedAccess` and
`verbatimModuleSyntax`, under the ES2022 ceiling that Hermes sets. It holds only what Foundation
adds on top of `expo/tsconfig.base`, so a Consumer App extends both, Expo's base first.

The options come from Grateful Me's `tsconfig.json` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a).
Grateful Me keeps its own copy.

## Setup

1. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/tsconfig
   ```

2. Extend Expo's base, then the preset. When two entries of `extends` set the same option, the later
   one wins, so the preset's `target` and `lib` replace Expo's `ESNext`.

   ```jsonc
   // tsconfig.json
   {
     "extends": ["expo/tsconfig.base", "@byarcadia-app/tsconfig"],
     "compilerOptions": {
       "paths": { "@/*": ["./src/*"] },
     },
     "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"],
   }
   ```

`paths`, `include` and `exclude` stay in the app. TypeScript resolves them against the file that
sets them, so the preset sets none of them.

## What it sets

| option                     | why                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `target`, `lib`            | ES2022. Hermes ships a subset of ESNext, and a builtin it lacks type-checks, then crashes on a device. `lib` replaces Expo's list instead of adding to it, so it names `DOM` again, as Expo does. |
| `strict`                   | The default since TypeScript 6.0; the preset sets it for an app on 5.x.                                                                                                                           |
| `noUncheckedIndexedAccess` | An index read may be `undefined`, so the code checks it before using it.                                                                                                                          |
| `verbatimModuleSyntax`     | A type comes in through `import type`, so a compiler that reads one file at a time, as Babel does, can drop it without the types.                                                                 |

## What it leaves to the app

- **A builtin past ES2022 that Hermes ships.** The app declares it in its own `.d.ts` once it has
  run on a device, as Grateful Me's `src/types/hermes-builtins.d.ts` declares `findLast`.
- **`exactOptionalPropertyTypes`**, which stays off, as in Grateful Me: prop types from upstream
  packages fail it.

## Versions

The preset needs TypeScript 5.0 or later, the first that takes an array in `extends`. Its test
type-checks a Consumer App with the TypeScript Foundation pins. That app extends a copy of the
options in Expo 57's `expo/tsconfig.base`, then the preset, linked into its `node_modules` as pnpm
links an install.
