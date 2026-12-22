---
"@byarcadia-app/ui": minor
---

**Breaking:** under a native header, the content of `ScreenLayout`'s own scroll view keeps its own
height instead of growing to the view's. iOS adds its insets around that content, so a screen whose
content fits scrolled by them; it now stays still. A screen that fills or centres its content there,
with `flex-1`, `mt-auto` or `justify-center`, asks for the growth, and scrolls by the insets as before:

```diff
- <ScreenLayout padding="standalone">
+ <ScreenLayout padding="standalone" contentContainerClassName="grow">
```

`useBarOptions` takes a `variant`: `"clear"` for a transparent bar with no hairline, and `"sheet"` for
the bar and the screens of a sheet's `Stack` on `--color-overlay`. `useFormSheetOptions` takes
`detents`, such as `[0.6, 1]`, and `hasGrabber`. The entry exports `BarVariant` and `FormSheetConfig`.
