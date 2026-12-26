---
"@byarcadia-app/ui": patch
---

`ui` is tested on `heroui-native` 1.1.2 and `tailwind-merge` 3.7.3, and no export changes. An app that takes these
versions draws differently:

- A card, such as a `SettingsSection`, has a 1px ring in place of its soft shadow, in dark mode too.
- A field of the `secondary` variant and the track of primary tabs have a see-through fill.
- An input, checkbox or radio with no `variant` inside a `Card` or another surface draws as `primary`, not `secondary`.
  Pass `variant="secondary"` to keep it.
- A font size in `classNames` drops `ui`'s line height on that part, so the text takes the font's own. Name a `leading-*`
  beside the size to set one.

An app on `heroui-native` 1.1.2 may take `tailwind-variants` 4.
