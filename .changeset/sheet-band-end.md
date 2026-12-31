---
"@byarcadia-app/ui": minor
---

A pushed screen of a `SettingsSheet` may draw an action at the end of its band, in place of the ×. It
passes `end` with its `backLabel`, and no `closeLabel` or `onClose`. `SheetBand` takes `end` too, with
`canClose={false}`. A screen without `end` keeps its ×. Nothing breaks.

```tsx
<SettingsSheet
  title="Places"
  backLabel="Back, Settings"
  end={<IconButton icon="plus" accessibilityLabel="Add a place" onPress={addPlace} />}>
```
