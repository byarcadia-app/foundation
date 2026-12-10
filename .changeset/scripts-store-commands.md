---
"@byarcadia-app/scripts": minor
---

Add `bascripts store listing`, `bascripts store shots` and `bascripts store pricing`, which sync an app's `store/listing/`, `store/shots/` and `store/pricing/prices.json` with App Store Connect through `asc`. Each prints a plan, `--check` exits 1 on drift, and `--confirm` applies it after a `y` at a terminal; `store listing` also takes `--pull` and `--stats`. The commands work on the git top level of the directory they run in, read the app id from `--app` or `eas.json`, and require `asc` 5.14.1 on the `PATH`. Each command also takes `--offline`, which runs its offline checks alone, with no `asc` and no `eas.json`, and exits 1 on a finding: the command for an app's Gate. It cannot be combined with `--check`, `--confirm`, `--pull` or `--stats`.

```json
{
  "scripts": {
    "store:listing": "bascripts store listing",
    "store:shots-sync": "bascripts store shots",
    "store:pricing": "bascripts store pricing"
  }
}
```
