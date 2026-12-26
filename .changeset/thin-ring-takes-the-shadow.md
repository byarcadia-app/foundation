---
"@byarcadia-app/ui": patch
---

`ui` is tested on `heroui-native` 1.1.2 and `tailwind-merge` 3.7.3, and no export changes. An app that takes these
versions draws differently:

- A card, such as a `SettingsSection` or HeroUI's `Card`, and a `primary` field, such as an input, a select or a
  checkbox, have a 1px ring and a faint drop in place of the soft shadow. In dark mode, where they had neither, they
  have both.
- A `secondary` or `tertiary` `Card` or `Surface` has no shadow and no ring.
- A field of the `secondary` variant and the track of primary tabs have a see-through fill.
- An `Input`, `TextArea`, `InputOTP`, `Checkbox`, `Radio` or `RadioGroup` with no `variant` inside a `Card` or another
  surface draws as `primary`, not `secondary`. Pass `variant="secondary"` to keep it.
- A font size in `classNames` drops `ui`'s line height on that part: a size in brackets takes the font's own, and one
  such as `text-lg` brings its own. Name a `leading-*` beside the size to set one.

`heroui-native` 1.1.2 also accepts `tailwind-variants` 4, which this repository does not test.
