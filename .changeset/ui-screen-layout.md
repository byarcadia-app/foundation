---
"@byarcadia-app/ui": minor
---

`ScreenLayout` is a screen's frame. It applies the safe-area insets of four screen shapes,
`tabbed`, `standalone`, `pager` and `step`, so no screen computes an inset. A `footer` rides the
keyboard, and the content fades into it while more scrolls below. A `keyboardBlock` keeps a field's
block whole above the lifted footer, and `useKeyboardSqueeze` gives the points its field gives up.
The scaffold takes a flow or a floating `header`, a `scrollOffset`, a `fab` and a `background`
slot for the app's own glow or scene. `screenContentClasses(padding, { flowHeader, footer })`
gives a child that is itself the scroll view, under `scrolls="child"`, the padding the scaffold
puts on its own content: under a flow header it drops the top inset, which the header row takes,
so a list below the header clears the status bar once. A floating header needs the scroll view
the scaffold renders, so the props type refuses `headerMode="floating"` with `scrolls="child"`.
The app installs `react-native-keyboard-controller` with `pnpm expo install` and renders
`HeroUINativeProvider` inside its `KeyboardProvider`; `react-native-safe-area-context` is a peer too. The agent skill
carries the README's ScreenLayout section.
