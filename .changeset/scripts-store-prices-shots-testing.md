---
"@byarcadia-app/scripts": minor
---

Export the `prices.json` schema, the shot checks and the fake `asc` through the `@byarcadia-app/scripts/store` subpath and a new `@byarcadia-app/scripts/store/testing` one, so an app drops its own copies and `bascripts store` runs the same code.

`./store` adds `PRICES`, `pricesSchema`, the `Prices` type, `loadPrices`, `requirePrices` (a `Refusal` on findings), `writePrices` (territories in alphabetical order) and `toCents` for the prices file, and `SHOT_SIZE`, `DUO_SIZE`, `UNIVERSAL_SIZE`, the `Size` type, `DUO_DIR`, `UNIVERSAL`, `sha256Of` and `pngProblems` for the Store shots.

`./store/testing` exports `fakeAsc`, `exited`, `flagOf` and the `Call` type: an `asc` answered by hand, so an app's tests of its own store scripts run without the real one.

```ts
import { loadPrices, pngProblems } from "@byarcadia-app/scripts/store";
import { exited, fakeAsc } from "@byarcadia-app/scripts/store/testing";
```
