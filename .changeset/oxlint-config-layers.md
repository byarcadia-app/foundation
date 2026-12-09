---
"@byarcadia-app/oxlint-config": minor
---

Add the subpath export `@byarcadia-app/oxlint-config/layers`: `layerOverrides` turns an app's map of the Layers of `src/` (ADR 0012) into `no-restricted-imports` overrides, and `ownerPatterns` adds the owner folders of a package to a rule the app writes itself. The map's `paired` Layer and `deepImports` are optional, and `paired.config` names the app's lint config in the messages that send a new pair there. The overrides also ban `export *` in each `index.ts` another Layer enters through.

```ts
import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";
```
