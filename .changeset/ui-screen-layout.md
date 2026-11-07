---
"@byarcadia-app/ui": minor
---

`ScreenLayout` is a screen's frame. It applies the safe-area insets of four screen shapes,
`tabbed`, `standalone`, `pager` and `step`, so no screen computes an inset. A `footer` rides the
keyboard, and the content fades into it while more scrolls below. A `keyboardBlock` keeps a field's
block whole above the lifted footer, and `useKeyboardSqueeze` gives the points its field gives up.
The scaffold takes a flow or a floating `header`, a `scrollOffset`, a `fab` and a `background`
slot for the app's own glow or scene. `screenContentClasses` gives a shape's content padding to a
child that is itself the scroll view, under `scrolls="child"`. The app installs
`react-native-keyboard-controller` with `pnpm expo install` and renders `HeroUINativeProvider`
inside its `KeyboardProvider`; `react-native-safe-area-context` is a peer too. The agent skill
carries the README's ScreenLayout section.
