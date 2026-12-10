---
"@byarcadia-app/scripts": minor
---

Add `bascripts store listing`, `bascripts store shots` and `bascripts store pricing`, which sync an app's `store/listing/`, `store/shots/` and `store/pricing/prices.json` with App Store Connect through `asc`. Each prints a plan, `--check` exits 1 on drift, and `--confirm` applies it after a `y` at a terminal; `store listing` also takes `--pull` and `--stats`. The commands work on the git top level of the directory they run in, read the app id from `--app` or `eas.json`, and require `asc` 5.14.1 on the `PATH`.

```json
{
  "scripts": {
    "store:listing": "bascripts store listing",
    "store:shots-sync": "bascripts store shots",
    "store:pricing": "bascripts store pricing"
  }
}
```
