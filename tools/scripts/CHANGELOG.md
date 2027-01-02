# @byarcadia-app/scripts

## 0.15.0

### Minor Changes

- 41f9c89: **Breaking:** `bascripts privacy-promises` fails on a text in a language with no phrases, and reports
  it as `UNCHECKED`, where it passed with a note. Have a person read those texts, then name the
  language in `.ai/privacy-promises.json`. For an app with Italian texts:

  ```diff
  - privacy-promises: no phrases for it: review those texts by hand    (exit 0)
  + UNCHECKED it: no phrases for this language, so this is not a pass  (exit 1)
  ```

  The entry that lets it pass once they are read:

  ```json
  {
    "unchecked": [{ "language": "it", "reason": "a native speaker reads each release" }]
  }
  ```

  The command finds privacy promises in French, Spanish and Dutch too, beside English, German and
  Polish. `Language` and `LANGUAGES` of `@byarcadia-app/scripts/privacy-promises` hold `fr`, `es` and
  `nl`.

## 0.14.0

### Minor Changes

- 011b33a: `bascripts mcp setup` registers `expo` only: Applyra takes the place of Astro, and an app declares its MCP server in a `.mcp.json` of its own, as the Starter's does. `store listing --check` words its refusal of a store code for no one tool, and accepts the same files.

  Nothing breaks: the command removes nothing already registered. Remove Astro by hand:

  ```sh
  claude mcp remove astro --scope user    # the account's registration
  claude mcp remove astro --scope local   # in a project that registered its own
  ```

## 0.13.1

### Patch Changes

- c675d41: `privacy-promises` lets a privacy policy say that the maker does not receive, see or store payment details, in English, German and Polish: "We do not receive your payment details." passes. The same sentence about anything else, such as notes, still fails, also when it names payment details beside it. Nothing breaks.

## 0.13.0

### Minor Changes

- 8336caa: `bascripts privacy-promises` fails on a text that promises what the phone or a report does with a person's data, such as "your notes stay on your iPhone" or "no report holds your notes", in English, German and Polish. It reads the translations, the permission texts, the listing and the review notes, and names the file, the key and a wording that holds. Nothing breaks: an app that already runs turns it on with one more entry in `gate.steps` of `.ai/agentic.config.json`, and a new app has it from the Starter.

  ```json
  { "command": "pnpm exec bascripts privacy-promises" }
  ```

  A sentence that only says where a thing is, such as a file after a step that failed, goes into `.ai/privacy-promises.json` with its `file`, `key`, `sentence` and `reason`. `@byarcadia-app/scripts/privacy-promises` exports the same phrases as `privacyPromises(text, language)`, for the check of a site.

  `byarcadia-app-copy` says what to write in place of "stays on your iPhone" and "never leaves your iPhone", and looks for a privacy promise in the permission texts and the App Review notes too. Run the skills sync after the bump.

## 0.12.1

### Patch Changes

- fbf1d4b: The tarball ships `CHANGELOG.md`, so the breaks of a bump read in `node_modules`.

## 0.12.0

### Minor Changes

- 7370412: **Breaking:** `store pricing` fails on an offer, a prices file with `fullPrice`, when it and the
  full price's file carry different `priceLevels`, when either names no `inAppPurchase`, or when both
  name the same one. Give the two files the same `priceLevels`, and each its own in-app purchase:

  ```diff
    // store/pricing/prices.json, the full price
  + "inAppPurchase": "1111111111",
    "priceLevels": { "anchor": "POL", "floor": 0.3, "keepAbove": 0.9, ... }

    // store/pricing/offer.json
  + "inAppPurchase": "2222222222",
  - "priceLevels": { "anchor": "POL", "floor": 0.4, "keepAbove": 0.9, ... }
  + "priceLevels": { "anchor": "POL", "floor": 0.3, "keepAbove": 0.9, ... }
  ```

## 0.11.3

### Patch Changes

- ccfa294: `store shots-export` takes a runtime cache filled from today's `list_files` reply, which names
  `artifact-type/dc-runtime.js` in `of_type_paths_and_bytes` with its byte count and no `sha256`. It
  refused every such cache. A runtime of another size is still refused, and a reply that does not name
  it says so. Nothing breaks: a saved reply that gives the runtime's `sha256` works as before.

## 0.11.2

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.

## 0.11.1

### Patch Changes

- 4fe378c: `bascripts skills sync` passes `--no-gitignore`, so `skills` 1.11.0 and later leave the app's
  `.gitignore` as it is. Nothing breaks: an earlier `skills` ignores the flag.

## 0.11.0

### Minor Changes

- a7288e9: `bascripts store status` prints what the editable version in App Store Connect still misses before it can go to App Review: the version and its build, each locale's listing and 6.9" screenshots, the price, the in-app purchases, the age rating, the review details and the privacy policy URL, as `asc` reads them. It exits 1 while something is missing and only reads. What `asc` cannot read, such as the App Privacy answers, is listed to check by hand. Nothing breaks. An app adds `"store:status": "bascripts store status"` to its scripts.

### Patch Changes

- 7bb5c78: The command that `bascripts simulator` prints when a worktree has no simulator, and its README, record a new one only when `simctl create` succeeds. A failed `create` no longer leaves its error text in `dw-sdlc-simulators` as if it were a simulator.
- 73abeed: `bascripts licences` lists a package that ships and that only a peer dependency installs, an optional
  one included. `expo-router` 58.0.35 takes `@react-native-masked-view/masked-view` that way, and the
  command stopped there with `ships, but no production dependency installs it`. Nothing breaks: a list
  that is up to date stays the same.
- 5457aa6: The plan of `bascripts store shots` checks an iPhone Duo set against App Store Connect at the size its files have, so a landscape set is checked at 2853 × 2007 and no longer at the portrait size. The `byarcadia-app-store-shots` skill has no look-up by hand for a landscape set.
- 48ea59a: `bascripts store shots-export` names `node_modules/@byarcadia-app/scripts/README.md#the-runtime-cache` where the Canvas cache is missing or wrong, and the README says how to fill it. The path it named before, `docs/agents/store-shots.md`, is not in an app made by `pnpm new-app`.

## 0.10.1

### Patch Changes

- 33d1b47: The README names `agent-device` 0.21.48 for `bascripts simulator`, the release the Starter pins: from 0.22 on, `replay` and `test` need a plugin of their own.

## 0.10.0

### Minor Changes

- 2e9f8aa: `bascripts simulator <agent-device arguments>` runs the app's own `agent-device` on the iOS
  simulator of the worktree it runs in: the one `dw-sdlc-simulators` in the git directory lists,
  passed as `--platform ios --udid`. With no booted one it says how to create or start it, and it never
  picks a simulator because it is booted. Nothing breaks. An app with a wrapper of its own for this
  installs `agent-device` as before and deletes the wrapper.

## 0.9.0

### Minor Changes

- 7a122aa: `bascripts store price-levels` comes with a price-level rule, so an app that prices by price level holds only its numbers in `store/pricing/prices.json`. A high-income territory, one the World Bank lacks, and one whose factor reaches `keepAbove` keep Apple's price; any other pays the anchor's discount scaled by its price level, never under `floor`, at a plain price point, or the nearest one when none is within `windows`. The command runs it when the app has no `scripts/store/pricing/rule.ts` and passes no `--rule`, and prints which rule priced. An app's rule wins as before, so nothing breaks: an app that holds a copy of the Tool's rule deletes it, with its tests.
- 6d42311: `bascripts mcp setup` registers `astro` in user scope, so the keyword tool answers in every
  repository of the account after one run. `expo` stays in the local scope of the project. Nothing
  breaks: a server that is registered already is left as it is. A project that holds `astro` in its
  local scope keeps it; to move it, run `claude mcp remove astro --scope local` there, then
  `pnpm mcp:setup`.
- a18fb09: An offer's prices file can name the full price it belongs to and the smallest discount: `"fullPrice": { "file": "store/pricing/prices.json", "minimumDiscount": 0.2 }`. For such a file `bascripts store pricing` fails on a price under the full price by less than that, and on a territory only one of the two files sets; `bascripts store price-levels` prices the territories the full price sets and lowers each offer that is too near, the anchor's and the base territory's prices kept; and the new `bascripts store discounts --prices <file>` prints the full price, the offer and the discount of every territory. A file with no `fullPrice` works as before, so nothing breaks. An app with scripts of its own for this adds `fullPrice` to its offer's file, checks it with `bascripts store pricing --offline --prices <file>` and deletes them.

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
