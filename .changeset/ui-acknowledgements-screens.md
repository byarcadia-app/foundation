---
"@byarcadia-app/ui": minor
---

Add the Acknowledgements screens. `createAcknowledgements` takes the app's loader of `licences.json`, which `bascripts licences` writes, loads it once and parses it with `acknowledgementsSchema`; a failed load or parse goes to `onError` once. `AcknowledgementsScreen` lists every work, `LicenceScreen` shows one work's text in paragraphs a long press copies, and `FeaturedAcknowledgementsScreen` puts the few works the app is built on in front of the full list. The app passes its words, its sheet's labels and its navigation.

`zod` ^4.0.0 is a new peer: install it beside the Package, `pnpm add zod`.
