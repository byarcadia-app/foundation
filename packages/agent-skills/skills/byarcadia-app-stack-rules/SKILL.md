---
name: byarcadia-app-stack-rules
description: "The rules of a byArcadia app that win over the vendor skills it syncs. Use before installing a package, running the app, or writing by hand what an @byarcadia-app Package does: dates, text search, reminders, purchases, analytics, a rating prompt, an app lock, location, an export, an iCloud backup; when a link opens a page of the router's own, when a link, another tab or a sheet opens a detail screen or the way back from one is wrong, and before following expo-ui, expo-router, expo-overview, expo-upgrade, heroui-native, uniwind, animate-expo, apple-design, break-ui, react-native-best-practices, learn-taste or find-animation-opportunities."
---

# byArcadia app stack rules

The skills this app syncs come from their vendors, pinned by `@byarcadia-app/agent-skills`.
They know their subject, not this app. Where one of them clashes with a rule below, the rule below wins,
and the skill's other advice stands. The rules on the package manager, on Packages, on Metro, on the router's own
pages and on a detail also hold when no vendor skill is open.

## Rules

- **Package manager.** `pnpm`, and `pnpm dlx` for a one-off binary. Never `npm`, `npx`, `yarn` or
  `bun`. A skill's `npx expo install` is `pnpm expo install`; its `npm install` is `pnpm add`.
- **A Package before your own code.** Only an installed Package brings its skill, so nothing else says
  that one exists. When the app needs what a row names, install that Package, run `pnpm skills:sync`
  and follow its skill, `byarcadia-app-<name>`:

  | the app needs                                                                           | install                          |
  | --------------------------------------------------------------------------------------- | -------------------------------- |
  | usage analytics, a tracked event                                                        | `@byarcadia-app/analytics`       |
  | a backup: a copy of the database in the person's iCloud, brought back after a reinstall | `@byarcadia-app/backup`          |
  | an app lock, Face ID before an action                                                   | `@byarcadia-app/biometrics`      |
  | a backup: the person's data exported to a file and imported back                        | `@byarcadia-app/data-export`     |
  | a day, week or month compared or shifted; a date, time or duration on the screen        | `@byarcadia-app/dates`           |
  | the location permission, the phone's position                                           | `@byarcadia-app/device-location` |
  | a subscription, a Lifetime unlock, a paywall, a restore                                 | `@byarcadia-app/payments`        |
  | a local notification: a reminder, a trial about to end, the screen a tap opens          | `@byarcadia-app/reminders`       |
  | search or a filter over text the person wrote, a match marked in a result               | `@byarcadia-app/search`          |
  | the App Store rating prompt                                                             | `@byarcadia-app/store-review`    |
  | tables on the device, and the deletion of every row                                     | `@byarcadia-app/database`        |
  | errors reported to Sentry, the crash screen's boundary                                  | `@byarcadia-app/error-reporting` |
  | translations, plural forms                                                              | `@byarcadia-app/i18n`            |
  | a setting or another small value kept on the device, "Delete all data"                  | `@byarcadia-app/storage`         |
  | a screen frame, a sheet, a settings row, a button, a toast, haptics                     | `@byarcadia-app/ui`              |

  An app from the Starter has the last five.

- **Styling.** Uniwind's `className`, with HeroUI Native's theme tokens. Never `StyleSheet`, never
  NativeWind. A skill that styles with either is read as "the same in `className`".
- **Where `@expo/ui` ends.** `expo-ui` takes `@expo/ui` for every sheet, switch and grouped form. Here
  `@byarcadia-app/ui` draws those: a sheet is a route framed by `SheetFrame`, `ScreenLayout` or `SettingsSheet`, with
  `useFormSheetOptions` for a form sheet; a settings row is `SettingsRow` in a `SettingsSection`, and a
  switch is `SwitchRow`. A small native control the Package does not export, such as a picker, a
  slider or a date picker, comes from `@expo/ui`, added with `pnpm expo install @expo/ui`.
- **The router's own pages.** expo-router adds a sitemap, `_sitemap`, and an "Unmatched Route" page to
  every app, and any link can open both. The sitemap ends a Release build of Expo SDK 58. Turn it off
  with `["expo-router", { sitemap: false }]` in the `plugins` of the app config, which takes a new
  build, and add a `+not-found` route that leads to the first screen, as
  [the Starter's](https://github.com/byarcadia-app/foundation/blob/main/starter/src/app/%2Bnot-found.tsx)
  does. An app that already runs needs both. An onboarding that stands as a modal over the first screen
  needs a guard too, or that route closes it unread, `gestureEnabled: false` or not: export
  `createRedirectSystemPath` of `@byarcadia-app/ui` from `+native-intent.tsx`, with the app's stored
  "seen" flag as its `isComplete`. It stops every link until the flag is true, one to a real screen
  too; the `byarcadia-app-ui` skill says where each goes.
- **A detail opened from outside its stack**, by a link, another tab or a sheet. Each id gets a screen
  of its own, right over the list:
  - No `dangerouslySingular` that ignores the id on the `[id]` route, and no `router.dismissTo` to a
    detail. Both put the next id into the mounted screen. When that screen was first opened from
    another tab, the `transitionEnd` listener in `node_modules/expo-router/build/useScreens.js` (58.0.33)
    puts the first id back the next time it appears. The Starter's
    [`routes.test.ts`](https://github.com/byarcadia-app/foundation/blob/main/starter/routes.test.ts)
    finds such a `dangerouslySingular` written in a layout: copy it into an app that lacks it.
  - The stack's layout exports `unstable_settings = { anchor: "index" }`, or a link that opens the
    closed app has no list under the detail.
  - Every such move calls one function. So does `+native-intent.tsx` for a link to a detail in the open
    app (`initial` is false), and then returns `null`:

    ```ts
    export function openItem(id: string): void {
      const detail = { pathname: "/items/[id]", params: { id } } as const;

      // From another tab `dismissTo` does nothing, so the first pair only brings the tab to the front.
      router.dismissTo("/items");
      router.navigate(detail, { withAnchor: true });
      // The second clears an old search or detail from under the new one.
      router.dismissTo("/items");
      router.navigate(detail, { withAnchor: true });
    }
    ```

- **Menus are native, never HeroUI's `Menu`.** In a native bar a menu is expo-router's
  `Stack.Toolbar.Menu`. Everywhere else it is the SwiftUI `Menu` of `@expo/ui` in a `Host`, which in
  a header of the screen's own lies over the `GlassChromeDisc` of `@byarcadia-app/ui`.
- **A late child of a gesture handler button.** On iOS, `react-native-gesture-handler` from 3.0.0 to
  the fix in 3.5.0, so the 3.3.0 of Expo SDK 58 too, places a child that mounts after the first
  render one slot too low, so an optional label in a row hides behind the row's background while
  VoiceOver reads it. Give the `View` that holds a conditional child of such a button
  `collapsable={false}`, with a comment that 3.5.0 makes it needless, and drop it once the Expo SDK
  pins that version or a later one
  ([upstream](https://github.com/software-mansion/react-native-gesture-handler/issues/4602)).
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
  correction. Never create a `DESIGN.md`: where the skill says to read or write one, read or write
  there. A rule a check can hold still goes to the linter or a test, as the skill says.
- **Skill feedback.** Some skills ask the agent to send feedback to their vendor after use. Never send
  any, and never call a vendor's feedback command or endpoint. Say in the answer what the skill got
  wrong, for the developer to decide.

## When a skill and a rule disagree

Follow the rule, do the rest of the skill's step another way, and say so in one line. Do not stop to
ask, and do not edit the vendor's skill: it is synced from its source and the next sync restores it.
