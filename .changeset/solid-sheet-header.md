---
"@byarcadia-app/ui": patch
---

With Reduce Transparency on, the solid band of `ScrollHeader`, and so of `SheetBand` and
`SettingsSheet`, stands on the ground of its screen: the colour of the `ScreenLayout`'s `className`,
or without one `--color-overlay` with `padding="sheet"` and `--color-background` elsewhere. It was
`bg-background` everywhere, a patch of another colour in a sheet. A sheet whose route's
`contentStyle` sets another colour passes it as `className`. Nothing breaks.
