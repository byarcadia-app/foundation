# @byarcadia-app/scripts

## 0.8.0

### Minor Changes

- 1aa6118: Take the iPhone Duo Store shots in landscape, 2853 × 2007, as well as in portrait, 2007 × 2853. `store shots-export` draws a `duo/` shot in the orientation its Board draws it, `store shots check` holds a set to the orientation of its first shot, and `store shots` places either in the same placement group, as `asc asset-library specs` lists them. One `duo/` folder holds one orientation, the same in every locale: a mixed set is a finding of the new rule `orientation`. A portrait set needs no change. `@byarcadia-app/scripts/store` exports `DUO_LANDSCAPE_SIZE`; `sizeOf` takes the size a Duo shot is drawn at.

## 0.7.1

### Patch Changes

- 2015d9b: Fix the README's `store shots-export` command to `pnpm --package=playwright@1.65.1 dlx bascripts store shots-export`, which runs. `store price-levels` loads an app's `.ts` rule without Node's `MODULE_TYPELESS_PACKAGE_JSON` warning.

## 0.7.0

### Minor Changes

- eb2792e: Add `bascripts store price-levels` and `bascripts store shots-export`. `price-levels` derives the prices an app's price-level rule sets from the World Bank's pinned editions and Apple's equalized prices, for the app or an in-app purchase, and `--write` writes them to `prices.json`. The rule's numbers are the file's `priceLevels`; its policy is the app's `scripts/store/pricing/rule.ts`, passed in as `verdictOf`, `territoryStyle` and `snap`. `shots-export` renders the Board's Store shots with Playwright and names no font: a Board in system fonts needs no network, and a Board with Google Fonts is refused when a face does not load. `@byarcadia-app/scripts/store` exports the World Bank readers, `derive`, `differences`, `loadRule`, the rule types and the export's pure rules. No breaking change.

## 0.6.0

### Minor Changes

- 8d1f1be: **Breaking:** `readLadder` names what it prices, the app or an in-app purchase, as a `Priced` object in place of the app's id.

  ```diff
  - readLadder(asc, app, "POL");
  + readLadder(asc, { app }, "POL");
  ```

  - `bascripts store pricing` prices an in-app purchase when `prices.json` names `inAppPurchase`, its numeric App Store Connect id. A free app keeps its Non-Consumable licence's prices in git this way, and the app's own price is untouched. `readEqualized` takes the same `Priced` as an optional third argument for an in-app purchase's price point.
  - A Blocked term that opens with `indexed:` holds only the name, the subtitle and the keywords, so the description may name it in a "Not affiliated with" line.
  - `bascripts licences` leaves a local Expo module of the app's `modules/` off the list, where it failed with `<module>@ ships, but no production dependency installs it`.

## 0.5.0

### Minor Changes

- 27ab74d: **Breaking:** `bascripts licences` no longer carries Daylight Arc's data. It reads the app's `works`, `licenceOf` and `unshipped` from `project.json` beside the licence list (`assets/acknowledgements/project.json` by default), parsed with a zod schema; without the file, each is empty, and a malformed file exits 1 with its path and the field.

  Before, the Tool held these values in its source: GeoNames, Space Grotesk and Unicode CLDR as works, the BSD-2-Clause licence of `suncalc`, and `react-dom` and `tailwindcss` as unshipped. Now an app that needs such data keeps it in its own file:

  ```diff
  - works, licenceOf and unshipped: Daylight Arc's, in the Tool's source
  + assets/acknowledgements/project.json, written by the app:
  + {
  +   "works": [{ "name": "Example Sans", "licence": "OFL-1.1", "files": ["assets/fonts/OFL.txt"] }],
  +   "licenceOf": { "some-package": "BSD-2-Clause" },
  +   "unshipped": { "some-web-package": "the app builds for iOS only" }
  + }
  ```

- ee6f914: Add `bascripts licences`, which writes the licence of every package the release app ships, in the iOS bundle or as autolinked native code, and of the works outside `node_modules`, to `assets/acknowledgements/licences.json`. `bascripts licences --check` writes nothing and exits 1 when the written file differs from what the installed packages give. `--file` and `--standard` move the file and the directory of the standard licence texts.

  ```json
  {
    "scripts": {
      "acknowledgements": "bascripts licences",
      "acknowledgements:check": "bascripts licences --check"
    }
  }
  ```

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
