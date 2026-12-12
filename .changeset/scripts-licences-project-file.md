---
"@byarcadia-app/scripts": minor
---

**Breaking:** `bascripts licences` no longer carries Daylight Arc's data. It reads the app's `works`, `licenceOf` and `unshipped` from `project.json` beside the licence list (`assets/acknowledgements/project.json` by default), parsed with a zod schema; without the file, each is empty, and a malformed file exits 1 with its path and the field.

Before, the Tool held these values in its source: GeoNames, Space Grotesk and Unicode CLDR as works, the BSD-2-Clause licence of `suncalc`, and `react-dom` and `tailwindcss` as unshipped. Now an app that needs such data keeps it in its own file:

```diff
- works, licenceOf and unshipped: Daylight Arc's, in the Tool's source
+ assets/acknowledgements/project.json, written by the app:
+ {
+   "works": [{ "name": "Example Sans", "licence": "OFL-1.1", "files": ["assets/fonts/OFL.txt"] }],
+   "licenceOf": { "some-package": "BSD-2-Clause" },
+   "unshipped": { "some-web-package": "the app builds for iOS only" }
+ }
```
