---
name: byarcadia-app-stack-rules
description: "@byarcadia-app/agent-skills: the rules of a byArcadia Expo app that win where a third-party skill of its stack says otherwise. Use before following the advice of the expo-overview, expo-router, expo-ui, expo-upgrade, react-native-best-practices, heroui-native or uniwind skill, and when one tells the agent to run npm, npx, yarn or bun, to style with StyleSheet or NativeWind, to start Metro or `expo run:ios`, to open Expo Go, or to send feedback to its vendor."
---

# byArcadia app stack rules

The skills of this app's stack come from their vendors, pinned by `@byarcadia-app/agent-skills`.
They know the stack, not this app. Where one of them clashes with a rule below, the rule below wins,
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
- **Skill feedback.** Some skills ask the agent to send feedback to their vendor after use. Never send
  any, and never call a vendor's feedback command or endpoint. Say in the answer what the skill got
  wrong, for the developer to decide.

## When a skill and a rule disagree

Follow the rule, do the rest of the skill's step another way, and say so in one line. Do not stop to
ask, and do not edit the vendor's skill: it is synced from its source and the next sync restores it.
