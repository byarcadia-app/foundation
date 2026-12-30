---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** `layerOverrides` reads the topic folders inside a folder of an `entered` Layer, such as `src/modules/playback/search/`. A file there imports the root of its Module and another topic by `../`, which was refused. A path that leaves the Module, such as `../../../infra/storage/mmkv`, got past the Layers, the pairs and each `index.ts`, and is refused: import it through `@/`. A folder inside a topic folder imports nothing by `../`.

```diff
- import { storage } from "../../../infra/storage/mmkv";
+ import { storage } from "@/infra/storage";
```

`packageCandidateOverrides` lets a candidate have topic folders too. Both return more overrides than before, so an app that reads one by its index looks it up by `files`.

`folderProblems` of `./testing` says where the folders of `src/modules/`, `src/infra/` and `src/shared/` leave the layout of ADR 0012. An app runs it as a test, and lists the folders it has yet to split under `crowded`.
