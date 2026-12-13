---
"@byarcadia-app/storage": patch
---

The `byarcadia-app-storage` skill changes an entry's shape under its own key with a `z.codec` whose input is a union of the new shape and the old, so an old value moves at its first read. A new key and a copy stay for a rename and for values the app stored with MMKV's own setters.
