---
name: byarcadia-app-stack-rules
description: "@byarcadia-app/agent-skills: the rules of a byArcadia Expo app that win where a third-party skill it syncs says otherwise. Use before following the advice of the expo-overview, expo-router, expo-ui, expo-upgrade, react-native-best-practices, heroui-native, uniwind, animate-expo, apple-design, learn-taste, find-animation-opportunities or break-ui skill, and when one tells the agent to run npm, npx, yarn or bun, to style with StyleSheet or NativeWind, to write CSS, Pointer Events or Framer Motion, to call expo-haptics or Reanimated's useReducedMotion, to start Metro or `expo run:ios`, to open Expo Go, to write a DESIGN.md, or to send feedback to its vendor."
---

# byArcadia app stack rules

The skills this app syncs come from their vendors, pinned by `@byarcadia-app/agent-skills`.
They know their subject, not this app. Where one of them clashes with a rule below, the rule below wins,
and the skill's other advice stands.

## Rules

- **Package manager.** `pnpm`, and `pnpm dlx` for a one-off binary. Never `npm`, `npx`, `yarn` or
  `bun`. A skill's `npx expo install` is `pnpm expo install`; its `npm install` is `pnpm add`.
- **Styling.** Uniwind's `className`, with HeroUI Native's theme tokens. Never `StyleSheet`, never
  NativeWind. A skill that styles with either is read as "the same in `className`".
- **Metro and the simulator.** An agent never runs Metro, `expo start` or `expo run:ios` in the
  foreground: each holds the terminal until it is killed. Where the app must run, start it in the
  background, read its log from a file, and stop it when done; or give the developer the exact command
  to run.
- **Expo Go.** The app is a development build with native modules Expo Go lacks. Skip a skill's advice
  to start in Expo Go, to scan its QR code, or to test there.
- **Web advice in `apple-design`.** The skill teaches Apple's motion and design for the web. Keep its
  principles and translate its code: a CSS transition or `:active` state is a Reanimated animation on
  a `Pressable`, Pointer Events are Gesture Handler, a spring library is Reanimated's `withSpring`,
  `backdrop-filter` is the glass and blur of `@byarcadia-app/ui`, and `prefers-reduced-motion` is
  the Reduce Motion gate of `@byarcadia-app/ui`. Where `byarcadia-app-design` or the app's design
  rules say otherwise, they win.
- **`@byarcadia-app/ui` in `animate-expo`.** Keep its gate, its curves and its rules for the UI
  thread, and play what the Package already owns through the Package. A haptic is a call on the
  app's `haptics` from `createHaptics`, such as `haptics.selection()` or `haptics.light()`, and
  `scheduleOnRN(haptics.light)` from a worklet: never `expo-haptics` directly, which skips the
  app's haptics switch. Reduce Motion is `useReduceMotion` of `@byarcadia-app/ui`, never
  Reanimated's `useReducedMotion`, which is the value at launch alone. A spring after a gesture is
  `springConfig` for `withSpring`, with its `damping` as the skill's `dampingRatio`. The press of a
  button is `pressFeedback` on `UiProvider` once, never a scale written at the call site.
- **`find-animation-opportunities` on this stack.** It hunts in web code: read an `:active` state as
  the press of a `Pressable`, a conditional render as the same in React Native, and skip hover. Its
  values translate as `apple-design`'s code does. The skills it hands off to are not synced: build a
  picked row with `animate-expo`. Where motion helps at all, `byarcadia-app-design` wins.
- **`break-ui` on this stack.** Take its data catalogue, `CATALOG.md`, for the values to try, and not
  its CSS: no CSS fix, HTML page, URL parameter or browser zoom. A break is fixed with `className`
  and React Native's text and flex props, such as `numberOfLines`; the data toggle is a dev-only
  switch where the data enters; the narrow width is the smallest iPhone the app supports, and large
  text is the accessibility text sizes.
- **Where `learn-taste` writes.** A rule it learns goes where `byarcadia-app-design` sends a
  correction: the app's design rules, the file its `AGENTS.md` routes design rules to, such as
  `docs/design/rules.md`, or a Foundation issue for a rule every app needs. Never create a
  `DESIGN.md` beside them, and read the app's rules where the skill says to read `DESIGN.md`. A rule
  a check can hold still goes to the linter or a test, as the skill says.
- **Skill feedback.** Some skills ask the agent to send feedback to their vendor after use. Never send
  any, and never call a vendor's feedback command or endpoint. Say in the answer what the skill got
  wrong, for the developer to decide.

## When a skill and a rule disagree

Follow the rule, do the rest of the skill's step another way, and say so in one line. Do not stop to
ask, and do not edit the vendor's skill: it is synced from its source and the next sync restores it.
