---
"@byarcadia-app/ui": minor
---

`SettingsRow` takes `accessibilityRole="text"`. A row whose `control` is only drawn, such as a
placeholder bar while a value loads, has nothing to press, and VoiceOver now reads it as text where
the app says so. A row with a `control` that names no role stays a button. Nothing breaks.

```tsx
<SettingsRow
  title="Last copy"
  control={<PlaceholderBar />}
  accessibilityRole="text"
  accessibilityLabel="Last copy, loading"
/>
```
