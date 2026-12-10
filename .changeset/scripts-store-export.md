---
"@byarcadia-app/scripts": minor
---

Export the modules `bascripts store pricing` is built on through the `@byarcadia-app/scripts/store` subpath: `readLadder`, `pointAt`, `readEqualized` and `allowSlowPages` for a territory's price points, `Asc`, `ascWith`, `spawnAsc` and the pinned `ASC_VERSION`, `appIdOf`, and `Refusal`, `runScript`, `repositoryRoot` and `shownPath`, with their types. An app that derives its prices itself imports them in place of its own copies, so it and the command cannot drift on the pinned `asc` version or on how a price ladder is read.

```ts
import { ascWith, readLadder, spawnAsc } from "@byarcadia-app/scripts/store";
```
