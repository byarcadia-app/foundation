---
"@byarcadia-app/anti-slop": minor
---

Two new rules hold an app to the components `@byarcadia-app/ui` exports:

- `no-glass-view-outside-icon-button` reports expo-glass-effect's `GlassView`. It crashes on render
  on iOS 26 betas that ship without the glass API (expo/expo#40911), and below iOS 26 it draws a
  transparent view. `ui`'s `IconButton` and `GlassChromeDisc` check both gates and draw a fallback;
  the app hands `import * as GlassEffect from "expo-glass-effect"` to `UiProvider` whole, which
  passes.
- `no-heroui-button-outside-button` reports heroui-native's `Button`. `ui`'s `Button` is HeroUI's,
  its props untouched, with the light haptic every filled button plays on a press.

Each reports its export imported by name, read off a namespace or a `require`, destructured,
rendered as `<Namespace.Export>`, and re-exported, `export *` included. Both stay off until the
app's config lists them:

```json
{
  "anti-slop/no-glass-view-outside-icon-button": "error",
  "anti-slop/no-heroui-button-outside-button": "error"
}
```
