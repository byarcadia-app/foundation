---
"@byarcadia-app/scripts": minor
---

**Breaking:** `bascripts licences` no longer carries Daylight Arc's data. It reads the app's `works`, `licenceOf` and `unshipped` from `project.json` beside the licence list (`assets/acknowledgements/project.json` by default), parsed with a zod schema; without the file, each is empty, and a malformed file exits 1 with its path and the field. An app that relied on the old defaults (GeoNames, Space Grotesk, Unicode CLDR, the licence of `suncalc`, `react-dom` and `tailwindcss` as unshipped) writes them into that file:

```json
{
  "works": [{ "name": "Example Sans", "licence": "OFL-1.1", "files": ["assets/fonts/OFL.txt"] }],
  "licenceOf": { "some-package": "BSD-2-Clause" },
  "unshipped": { "some-web-package": "the app builds for iOS only" }
}
```
