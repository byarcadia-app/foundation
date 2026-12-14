---
"@byarcadia-app/ui": minor
---

**Breaking:** `zod` ^4.0.0 is a new peer, which the Package imports at its entry: an app without it fails to bundle. Install it beside the Package.

```diff
- pnpm add @byarcadia-app/ui
+ pnpm add @byarcadia-app/ui zod
```

Add the Acknowledgements screens. `createAcknowledgements` takes the app's loader of `licences.json`, which `bascripts licences` writes, loads it once and parses it with `acknowledgementsSchema`; a failed load or parse goes to `onError` once, as `"load"`. `AcknowledgementsScreen` lists every work, `LicenceScreen` shows one work's text in paragraphs a long press copies, and `FeaturedAcknowledgementsScreen` puts the few works the app is built on in front of the full list. The app passes its words, its sheet's labels and its navigation.
