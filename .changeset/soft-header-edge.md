---
"@byarcadia-app/ui": minor
---

`UiProvider` and `UiProviders` take `headerEdge`. With `"soft"`, the band of every `ScrollHeader`,
`SheetBand` and `SettingsSheet` fades content out under the header, in the screen's own colour, with
no hairline and no step of blur. Each of the three takes a `headerEdge` of its own, which wins over
the provider's. Without it a header keeps its blur and its hairline.

```tsx
<UiProviders headerEdge="soft" {...props} />
```

A screen or sheet whose colour is not `--color-background` passes it as the `className` of its
`ScreenLayout`, as `SettingsSheet` does with `bg-overlay`, and the fade takes it from there.
