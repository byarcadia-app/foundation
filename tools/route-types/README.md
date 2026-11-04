# @byarcadia-app/route-types

A CLI that writes Expo Router's typed routes for an Expo app without starting the dev server.
Expo Router types `Href` from `.expo/types/router.d.ts`, and only `expo start` writes that file.
The file is gitignored: in a fresh clone or in CI every `href` goes unchecked, and after a route is
added without starting the app the type check misreports it. `route-types` writes the same file
with the generator `expo start` runs.

It comes from Grateful Me's `scripts/generate-route-types.mjs` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a).
Grateful Me keeps its own copy.

## Setup

1. The app runs Expo SDK 57 or later with `expo-router`, and turns typed routes on in its app
   config:

   ```jsonc
   // app.json
   {
     "expo": {
       "experiments": { "typedRoutes": true },
     },
   }
   ```

2. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/route-types
   ```

3. Add a script, and run it after adding or moving a route, and in CI before the type check:

   ```jsonc
   // package.json
   {
     "scripts": {
       "routes:types": "route-types",
     },
   }
   ```

4. The app's `tsconfig.json` includes the file, as `expo start` sets it up:

   ```jsonc
   // tsconfig.json
   {
     "extends": "expo/tsconfig.base",
     "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"],
   }
   ```

## What it does

`route-types` works on the app in its working directory, as a package script runs it. It takes no
arguments: given one, it prints its usage and exits 2.

- It reads the app config with `getConfig` from the app's `expo/config`, as `expo start` does. The
  routes come from the expo-router plugin's `root`, else from `src/app` when it exists, else from
  `app`. Like `expo start`, it refuses a `root` outside the app.
- It runs `regenerateDeclarations` from `@expo/router-server`, the generator `expo start` runs,
  with the plugin's options. It resolves the generator as `@expo/cli` does, through the app's `expo`
  and then `@expo/cli`, so the file follows the app's Expo SDK.
- It makes `.expo/types/` when it is missing. The generator writes after a one-second debounce, so
  the CLI waits until Node has nothing left to run, then checks that the file was written.
- It exits 1 with a message when the app has no `expo`, when `experiments.typedRoutes` is off, and
  when the generator wrote nothing. The generator logs its own error instead of throwing it, so
  that error comes first.

`expo customize tsconfig.json` also writes the file without a dev server, but it updates the
tsconfig, `expo-env.d.ts` and `.gitignore` on the way, and never checks that the file was written.

## What it leaves to the app

- **`expo-env.d.ts` and the tsconfig's `include`.** `expo start` writes them once; the CLI writes
  only `.expo/types/router.d.ts`.
- **The `.expo/` ignore rule**, as Grateful Me's `.gitignore` sets it. The file is generated, so it
  stays out of git.

## Versions

The test runs the CLI on Consumer Apps that install `expo` 57.0.24 and `expo-router` 57.0.22, the
versions Grateful Me runs, then type-checks each route as an `Href`. The `catalog` of
`pnpm-workspace.yaml` pins both. Both are peers, at 57.0.0 or later. No test runs SDK 58, where
`@expo/cli` 58.1.18 calls `regenerateDeclarations` of `@expo/router-server` 58.0.20 with the same
arguments.
