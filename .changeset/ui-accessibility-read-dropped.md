---
"@byarcadia-app/ui": patch
---

A rejected read of Reduce Motion or Reduce Transparency is dropped when `UiProvider` has no `onError`, or the hook sits above `UiProvider`. Before, it was rethrown on a later task, which a release build treats as fatal. The hook keeps its last value and still follows the setting's changes. A throw from `onError` itself is still rethrown.
