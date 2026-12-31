---
"@byarcadia-app/ui": minor
---

`UiProviders` takes `focus`, expo-router's `useIsFocused` in an object, and a toast at the bottom then
stands over what the screen in front ends with: a native tab bar, the footer or the `fab` of a
`ScreenLayout`, the footer of a `SheetFrame`, or the edge of a sheet. `useToastAnchor` keeps it over a button pinned outside a footer.
While a toast is up, the content of the screen scrolls clear of it, and `useToastRoom` gives that room
to a scroll view of the app's own. An app that passes `focus` drops its list of routes and the
`bottom` of its `toastInsets`. Nothing breaks: without `focus` every toast stays at `toastInsets`.
