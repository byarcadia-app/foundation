---
"@byarcadia-app/ui": patch
---

The footer of a `ScreenLayout` with `padding="sheet"` stands on the ground of its sheet, lifted and at
rest. Its layer and the fade of the content into it take the colour of the layout's `className`, or
`--color-overlay` without one, in place of `--color-background`.

No signature changes. A sheet that is not on the overlay, such as one on the `contentStyle` of
`useScreenOptions`, passes its colour as the `className`:

```tsx
<ScreenLayout padding="sheet" className="bg-background" footer={<Save />}>
```
