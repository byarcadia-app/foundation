---
"@byarcadia-app/ui": patch
---

The soft header of a `ScreenLayout` with `padding="sheet"` fades into the ground of its sheet: the
colour of the layout's `className`, or `--color-overlay` without one, as the sheet's footer does. It
faded into `--color-background` without a `className`, which showed as a patch at the sheet's top.

No signature changes. A sheet that is not on the overlay, such as one on the `contentStyle` of
`useScreenOptions`, passes its colour as the `className`:

```tsx
<ScreenLayout padding="sheet" className="bg-background" headerMode="floating" header={<SheetBar />}>
```
