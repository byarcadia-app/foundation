---
status: accepted
---

# `ui` adds to HeroUI Native what Grateful Me built on it, and holds the haptics, colour scheme and accessibility settings a screen needs

A Consumer App builds its screens from HeroUI Native (ADR 0013), and Grateful Me built a layer above it that a second app needs as much as the first: a screen scaffold that owns the safe-area insets, the keyboard and the footer; an icon-only button on iOS 26 Liquid Glass with a HeroUI fallback; an SF Symbol tinted from the theme; a back header; and a HeroUI button that plays a haptic on each press. These live in one Package, `ui`. It adds only what HeroUI does not ship, colours through the theme's tokens alone, so a brand stays in the app's CSS, and runs on iOS alone, as byArcadia's apps do. It also holds the app's haptics, its colour scheme and the system's accessibility settings, the native notice and destructive-confirm alerts, a guarded write, and the first-run gate with its deep-link guard and `goBackOrHome`, so an app installs and imports one Package for its UI.

## Considered options

- **A Package per component**, such as a screen scaffold and a glass button. The components call each other and read one provider, so an app installs all of them at matching versions in any case.
- **One Package with an entry per component.** An entry lets an app leave out a peer it does not install, and an app on HeroUI Native installs every peer of `ui` but `react-native-keyboard-controller` already.
- **`accessibility`, `haptics` and `color-scheme` as Packages that `ui` re-exports.** Each keeps its own version, but `UiProvider` takes their types, so a major release of any of them is a major release of `ui`, and an app that installs one beside `ui` at another version hands `UiProvider` a type it does not take. Separate Packages cost a README, a skill, an API report and a release each, and protect nothing.
- **No re-exports.** An app that installs `haptics` beside `ui` at another version hands `UiProvider` a `Haptics` of a type `ui` does not take.
- **Grateful Me's look as parameters**: the glow behind its screens, its tag colours, and the badge that names a screen's design board. They are that app's design, not a building block; an app draws its own background in the scaffold's `background` slot.
- **A haptic wired at each call site**, through `onPressIn` on HeroUI's button. HeroUI Native plays no haptics, and its provider takes no handler for a press, so the button that plays one is a component of `ui`.

- **`Redirect` from expo-router for the first-run gate.** It cannot come through `UiProvider` as a module, and `ui` imports none of expo-router (ADR 0007); the gate replaces through the provider's `router`.
- **Alert labels in a module-level store.** A plain function would read them without a provider, but global state outlives a test and an app's second root; the functions take the labels, and `useAlerts` binds them.

## Consequences

- `ui` declares `heroui-native` a peer although HeroUI's own peers reach `expo` through `expo-blur`: it renders HeroUI's components, which an app cannot hand over as a module. Its other peers are `uniwind`, `react-native-reanimated`, `react-native-worklets`, `react-native-safe-area-context` and `react-native-keyboard-controller`. `react-native-worklets` is Reanimated 4's own peer, so an app on Reanimated 4 installs it already.
- `ui` takes the app's `expo-glass-effect` and `expo-symbols` modules whole, an optional `expo-blur` module whole for `ScrollHeader`, and its expo-router `router` through `UiProvider`, and its `expo-application` module whole as the argument of `appVersion`, because those SDKs' own peer is all of `expo` (ADR 0007). The provider also takes the app's `Haptics`, and a component rendered outside it throws. A component's label, such as the back button's, is a prop of the component.
- `ui` takes the app's press once, as `UiProvider`'s `pressFeedback`: HeroUI Native's global config can only turn every animation off and reads the press per component, and an app may not wrap a Package's component to set it. The provider hands it to the Package's `Button`, to the HeroUI fallbacks of its glass buttons and to `ScrollHeader`'s title, with HeroUI's width coefficient off, so a press has one depth at every width; Liquid Glass keeps its own native press.
- Haptics, the colour scheme and the accessibility settings are modules of `ui` and release with it; an app that wants one installs `ui`.
- `ui` ships a stylesheet the app imports beside `heroui-native/styles`; its `@source` points Uniwind at the Package's build, since Uniwind does not scan `node_modules`.
- `ui` reads the safe-area insets Uniwind gets from `HeroUINativeProvider`, so the app mounts that provider and adds no inset wiring of its own.
- `ui` keeps Grateful Me's inset table for its four screen shapes, and adds `sheet` for a page sheet, whose safe area is the window's though it starts below the status bar; a second table becomes a parameter when an app needs one.
- `UiProvider` takes the words of the three alert buttons, `labels`, and an optional `onError(cause, { operation })`, the shape of `captureException` (ADR 0007). `showNotice` and `showDestructiveConfirm` are plain functions that take the labels; `useAlerts` binds them to the provider's. `useGuardedWrite` calls `onError`, then shows a notice.
- `ui` holds the first-run gate and its deep-link guard, and takes the app's read of the flag as a function, so it imports no storage. `FirstRunGate` replaces through the provider's `router` once per mount, because `Redirect` is expo-router's and `ui` imports none of it. Its layout effect queues the replace as early as React allows; expo-router's `replace` only queues, and the queue runs in a `useEffect`, so the replace lands after the first commit. `createRedirectSystemPath` runs outside React, in `+native-intent.tsx`, and takes no router.
- `anti-slop` holds `GlassView` to the icon button of `ui`, and HeroUI's `Button` to the one `ui` exports.
