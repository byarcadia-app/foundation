# @byarcadia-app/scripts

## 0.4.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.4.0

### Minor Changes

- 6f31ba1: Export the `prices.json` schema, the shot checks and the fake `asc` through the `@byarcadia-app/scripts/store` subpath and a new `@byarcadia-app/scripts/store/testing` one, so an app drops its own copies and `bascripts store` runs the same code.

  `./store` adds `PRICES`, `pricesSchema`, the `Prices` type, `loadPrices`, `requirePrices` (a `Refusal` on findings), `writePrices` (territories in alphabetical order) and `toCents` for the prices file, and `SHOT_SIZE`, `DUO_SIZE`, `UNIVERSAL_SIZE`, the `Size` type, `DUO_DIR`, `UNIVERSAL`, `sha256Of` and `pngProblems` for the Store shots.

  `./store/testing` exports `fakeAsc`, `exited`, `flagOf` and the `Call` type: an `asc` answered by hand, so an app's tests of its own store scripts run without the real one.

  ```ts
  import { loadPrices, pngProblems } from "@byarcadia-app/scripts/store";
  import { exited, fakeAsc } from "@byarcadia-app/scripts/store/testing";
  ```

## 0.3.0

### Minor Changes

- 673fefe: Export the modules `bascripts store pricing` is built on through the `@byarcadia-app/scripts/store` subpath: `readLadder`, `pointAt`, `readEqualized` and `allowSlowPages` for a territory's price points, `Asc`, `ascWith`, `spawnAsc` and the pinned `ASC_VERSION`, `appIdOf`, and `Refusal`, `runScript`, `repositoryRoot` and `shownPath`, with their types. An app that derives its prices itself imports them in place of its own copies, so it and the command cannot drift on the pinned `asc` version or on how a price ladder is read.

  ```ts
  import { ascWith, readLadder, spawnAsc } from "@byarcadia-app/scripts/store";
  ```

## 0.2.0

### Minor Changes

- e0c2bb5: Add `bascripts store listing`, `bascripts store shots` and `bascripts store pricing`, which sync an app's `store/listing/`, `store/shots/` and `store/pricing/prices.json` with App Store Connect through `asc`. Each prints a plan, `--check` exits 1 on drift, and `--confirm` applies it after a `y` at a terminal; `store listing` also takes `--pull` and `--stats`. The commands work on the git top level of the directory they run in, read the app id from `--app` or `eas.json`, and require `asc` 5.14.1 on the `PATH`. Each command also takes `--offline`, which runs its offline checks alone, with no `asc` and no `eas.json`, and exits 1 on a finding: the command for an app's Gate. It cannot be combined with `--check`, `--confirm`, `--pull` or `--stats`.

  ```json
  {
    "scripts": {
      "store:listing": "bascripts store listing",
      "store:shots-sync": "bascripts store shots",
      "store:pricing": "bascripts store pricing"
    }
  }
  ```

## 0.1.0

### Minor Changes

- e767c6a: First release. A `bascripts` command with three subcommands that an Expo app on the stack would
  otherwise write again: `mcp setup` registers the `expo` and `astro` MCP servers with the `claude`
  CLI and skips one that is there, `skills sync` runs the app's `skills sync` for the
  `@byarcadia-app/*` skills and, in CI, first removes the skills another skill fetched, and `types`
  writes `.expo/types/router.d.ts`, `expo-env.d.ts` and `src/uniwind-types.d.ts`.
