---
status: accepted
---

# The screen in front says where a toast stands

A toast is drawn over the whole app, and what it must not cover belongs to one screen: a footer, a tab bar, the edge of a sheet. `ScreenLayout` and `SheetFrame` already measure that, so each reports its place while it is in front and takes it back as it leaves. The app hands over its router's focus hook once, as it hands over every other module (ADR 0007), and `ui` still imports no router.

The hook comes in an object made outside the component. React Compiler's lint, which every app runs, refuses a hook passed as a prop.

The place moves a view inside HeroUI's `contentWrapper`. A new `toast` config would move the toast too, and would render every text of the app again.

## Considered options

- **A map from routes to heights in the app.** Each new screen with a footer needs an entry, and a footer that grows with Dynamic Type outgrows its number.
- **The last screen that mounted holds the place.** It needs no hook of the router, but a tab stays mounted behind the next one, so its footer would hold the place there.

## Consequences

- `ui` takes `focus` as an optional prop of `UiProviders`: without it a toast stays at the app's `toastInsets`.
- `ui` counts a screen as in front when the hook throws, and reports nothing: expo-router's throws on every render above the routes, where a gate stands. This departs from ADR 0007, which has `ui` report or rethrow what an app's callback throws.
- `ui` sees no view the app pins by itself, so such a view calls `useToastAnchor`.
- `ui` reads the height of a toast from HeroUI's view tree, so a HeroUI bump that changes the tree needs a look at the room under a toast.
- `ui` looks for centred content through a wrapper by React Native's own tag, `RN:View`, so a React Native bump needs a look at content in a wrapper under a toast.
- `ui` lets a `ScreenState` clear a toast by itself, since a screen cannot tell which part of a scroll view that
  fills it has to be seen. It finds the scroll views around it by React Native's tag, `…ScrollView`, so
  a React Native bump needs a look at a state under a toast.
- `ui` tells a sheet that iOS fits to its content by react-native-screens' view around it, and knows how iOS floats such a sheet from measurements, so a bump of react-native-screens or a new iOS needs a look at a toast over a button pinned in one.
