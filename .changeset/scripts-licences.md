---
"@byarcadia-app/scripts": minor
---

Add `bascripts licences`, which writes the licence of every package the release app ships, in the iOS bundle or as autolinked native code, and of the works outside `node_modules`, to `assets/acknowledgements/licences.json`. `bascripts licences --check` writes nothing and exits 1 when the written file differs from what the installed packages give. `--file` and `--standard` move the file and the directory of the standard licence texts.

```json
{
  "scripts": {
    "acknowledgements": "bascripts licences",
    "acknowledgements:check": "bascripts licences --check"
  }
}
```
