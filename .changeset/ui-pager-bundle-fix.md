---
"@byarcadia-app/ui": patch
---

`SwipePager` bundles with Metro for iOS again: its pan gesture config holds no spread, which the Worklets Babel plugin rejects in a gesture hook.
