---
name: byarcadia-app-ui
description: "@byarcadia-app/ui: the layer an iOS Expo Router app builds on HeroUI Native, from screen frame and glass buttons to haptics and colour scheme. Use when the app adds a screen, a footer CTA, a safe-area inset, a header that blurs over scrolling content, a close, back or floating button, an SF Symbol, an Alert, a guarded write, onboarding, a swipe pager, a deep link, a haptic, a colour scheme picker, a settings row, switch or sheet, a rate, share or contact-support link, an Acknowledgements or licences screen, or a crash screen; when it gates motion or glass on Reduce Motion or Reduce Transparency, lays a row out at the accessibility text sizes or moves something by a spring; when it imports HeroUI's Button or sets up its stylesheet or provider; or when it bumps @byarcadia-app/ui to a version with breaking changes."
---

# @byarcadia-app/ui

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/ui`. Its README sections are copied from that version's README, here and in `references/`.

## When to reach for it

- A screen: `ScreenLayout` with the `padding` of its shape. Its slots take the insets, so the screen
  has no `SafeAreaView`, `useSafeAreaInsets` or `*-safe-*` class, and its CTA goes in `footer`, not
  last in the content.
- A page sheet: `ScreenLayout` with `padding="sheet"`, which owns the sheet's top inset: no other
  shape borrowed for it, and no negative margin against the window's inset.
- A control clear of a side inset, such as iPhone Duo's trailing status bar: nothing of the app's
  own. Every `ScreenLayout` slot takes the side insets, a sheet its own overlap with them, and the
  app's gutter adds to them, so `useSafeAreaInsets().right`, `px-safe` and a wider gutter have no
  place there.
- A header over content that scrolls under it: `ScrollHeader` as the `header` of a `ScreenLayout`
  with `headerMode="floating"`. It draws the blur, so the app builds no `BlurView` from `expo-blur`
  and animates no blur `intensity`. Over a list that is its own scroll view, set `scrolls="child"`
  and call `useScreenScroll()` in the list, which feeds the offset: no `scrollOffset` by hand.
- A screen that opens scrolled to a point: `scrollRef` and `onContentSizeChange` on its
  `ScreenLayout`. A `scrolls="child"` layout needs no `ScrollView` of the screen's own for the ref.
- The providers of the root layout: `UiProviders`, which nests the gesture root,
  `ReduceMotionBridge`, `KeyboardProvider`, `HeroUINativeProvider` and `UiProvider`; no file of the
  app's own that nests them by hand.
- The press of every button: `pressFeedback` on `UiProvider` once, not an `animation` prop repeated
  at each call site.
- A close, back or floating action button: `IconButton`, in place of `GlassView` from
  `expo-glass-effect` in a screen or an icon-only HeroUI `Button` built by hand. A `plain` one
  stands on the background or on a `ScrollHeader`'s band, never over content with no band.
- A word in the chrome, such as "Now": `CapsuleButton`, in place of a HeroUI `Button` in a capsule
  built by hand where the chrome is glass.
- Chrome of the app's own that must own its outer node, such as a menu trigger: `GlassChromeDisc`
  inside it, or a branch on `useLiquidGlass()`.
- An SF Symbol anywhere: `IconSymbol`, with a HeroUI theme colour in place of a raw colour on
  `SymbolView`.
- A button with a label: `Button` and `Button.Label` from `@byarcadia-app/ui`, which plays the haptic
  itself: no import from `heroui-native`, and no haptic wired at the call site.
- The row above a standalone screen: `BackHeader`, which goes back or home through `goBackOrHome`.
- An element an automation tool or an agent drives: `testID` on each interactive component, valued
  `<surface>.<element>` as `references/buttons-and-icons.md` shows. A scenario finds it by that id, not by its translated
  label.
- Going back from a screen a deep link may open alone: `goBackOrHome` or `useGoBackOrHome`. Nothing
  is under such a screen, so `router.back()` alone does nothing there.
- A native notice or a destructive confirm: `useAlerts`, which holds the button labels, the app's,
  once in `UiProvider`; no `Alert.alert` by hand.
- A write behind a tap that can fail: `useGuardedWrite`. It allows one write in flight, reports to
  the app's `onError` and shows the notice, so the app writes no `try`/`catch` of its own.
- A first-run flow such as onboarding: `FirstRunGate` as the index route and
  `createRedirectSystemPath` as `redirectSystemPath` in `+native-intent.tsx`. Every link goes through
  the gate, and the root layout holds no conditional wrapper.
- Pages a person swipes through, such as onboarding: `SwipePager`, with the app's `page` and
  `onPageChange`; no pager of the app's own, no `ScrollView` with `pagingEnabled`, and no Reduce
  Motion branch at the call site. A view on a page that keeps its own touches, such as a slider,
  goes in `claims`, never in a gesture relation of the app's own with the pager.
- A haptic on a tap: `createHaptics` once, in the app's `src/infra/haptics/index.ts`, and its calls
  from each tap. Every haptic then follows the app's switch, which a direct `expo-haptics` call
  skips.
- The colour scheme: `createColorScheme` once, and `useColorScheme` wherever a screen reads the
  scheme or a picker ticks the choice. A direct `Uniwind.setTheme` paints a scheme that the next
  launch forgets.
- The accessibility text sizes: `useIsAx` for a font scale of 1.5 or more, and `useStacked` for a row
  whose values stack there or once one wraps. Motion that follows a gesture: `springConfig` for
  Reanimated's `withSpring`, `springStep` and `isAtRest` for a fling a hook steps by hand.
- Reduce Motion or Reduce Transparency: `useReduceMotion` and `useReduceTransparency`. They start
  from the best value at hand and follow each change, where `AccessibilityInfo` answers
  asynchronously and Reanimated's `useReducedMotion` is the value at launch alone.

- A settings screen: its cards from `SettingsSection`, `SettingsRow` and `SwitchRow`, with the
  app's words through props; no `ListGroup` rows built by hand, and no row with its own switch
  beside a row label VoiceOver reads twice. The screen that composes them stays in the app.
- A screen of a page sheet such as Settings: `SettingsSheet`, with the app's `closeLabel` and
  `onClose`. A sheet of another kind builds its header from `SheetBand` and `useSheetTitle`.
- Rate, Share and Contact support: `HelpSection`, with the app's App Store id, support address,
  `expo-application` and words. A row of the app's own calls `reviewUrl`, `storeUrl`,
  `supportMailUrl`, `openMail`, `openOutside` and `appVersion` itself.
- The "Share anonymous usage" switch: `UsageSwitch`, with the stored value and the app's two
  analytics calls, in a `SettingsSection` of the app's own. The version and maker lines under
  Settings or About: `AppFooter`.
- A toast that undoes a removal, such as "Removed Kate · Undo": `UndoToast` as the `component` of
  HeroUI's `toast.show`, with `UNDO_MS` as its `duration`; no `Toast` with an action built by hand.
- A palette colour for a native prop no class reaches, such as a header tint: `usePaletteColor`,
  or `usePaletteColors` over a constant list; no `useCSSVariable` parsed by hand.
- The app's `Operation` union of error-reporting: `UiOperation` in it, whole, never the Package's
  tags retyped one by one.
- An Acknowledgements screen, a licence's text or a short list of the works the app is built on:
  `createAcknowledgements` over the app's `licences.json`, and `AcknowledgementsScreen`,
  `LicenceScreen` and `FeaturedAcknowledgementsScreen` with the app's words and routes; no zod
  schema, list or paragraph wrapping of the app's own. A look of the app's own on them, such as a
  serif title or a wider card radius, goes through each screen's `classNames`. A frame of the app's
  own, such as a tab's push under the native header, takes `AcknowledgementsContent`,
  `LicenceContent` or `FeaturedAcknowledgementsContent` in place of the screen.
- A screen in place of the app after a crash or a failed migration: `CrashScreen`, which reads no
  provider.

Content, cards, forms and lists stay plain HeroUI. Glass is for chrome that floats above content.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and the providers it renders;
   - the CSS entry Uniwind compiles, `cssEntryFile` in `metro.config.js`;
   - `package.json`, for `heroui-native`, `uniwind`, `react-native-reanimated`,
     `react-native-worklets`, `react-native-gesture-handler`, `expo-glass-effect`, `expo-haptics`, `expo-symbols`, `expo-blur` and
     `react-native-keyboard-controller`;
   - each use of `GlassView`, `SymbolView`, `BlurView`, `expo-haptics`, `Uniwind.setTheme`,
     `AccessibilityInfo` and an icon-only HeroUI `Button`;
   - each screen's root, its safe-area insets and its keyboard handling.
2. Install with pnpm, and the three Expo SDK modules and keyboard-controller with
   `pnpm expo install`, as Setup shows, `expo-blur` too where a screen takes a `ScrollHeader`, and
   `expo-application` where the app calls `appVersion`.
   Then prebuild and rebuild the development build.
3. Import `@byarcadia-app/ui/styles` in the CSS entry, after `heroui-native/styles`.
4. Create the app's `haptics` once, with `createHaptics`, as `references/haptics.md` shows.
5. Render `UiProviders` once, in the root layout, with the app's `haptics`, its two modules
   imported whole, `expo-blur` imported whole as `blur` where a screen takes a `ScrollHeader`,
   expo-router's `router`, the translated `labels` of the alert buttons, if the app reports
   errors its `onError`, if its design sets one press, `pressFeedback`, and where its toasts sit,
   `toastPlacement`. Add `UiOperation` to the app's `Operation` union. Drop the app's own
   `GestureHandlerRootView`, `KeyboardProvider`, `HeroUINativeProvider` and `ReduceMotionBridge`.
6. Replace each glass button with `IconButton`, each `SymbolView` with `IconSymbol`, each HeroUI
   `Button` with the Package's, and each hand-built back row with `BackHeader`, which takes the
   translated label of its button. Give each screen a `ScreenLayout` with the `padding` of its
   shape, and move its CTA into `footer`. Replace each hand-built blur band over a floating header
   with `ScrollHeader`, and drop the `scrollOffset` that fed it.
7. Create the app's colour scheme with `createColorScheme`, call `applyStoredColorScheme()` in the
   root layout, as `references/color-scheme.md` shows. `UiProviders` renders `ReduceMotionBridge`.
8. Replace each `Alert.alert` with `useAlerts`, each hand-rolled in-flight flag around a write with
   `useGuardedWrite`, and each `router.back()` with `goBackOrHome`. For a first-run flow, make the
   index route a `FirstRunGate` and export `createRedirectSystemPath` from `+native-intent.tsx`.
9. Run the app's type check, then the app on an iOS 26 device. Turn Reduce Transparency on in iOS
   Settings → Accessibility → Display & Text Size while it runs: each glass button turns into
   HeroUI's.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/ui zod
pnpm expo install expo-glass-effect expo-haptics expo-symbols react-native-keyboard-controller
```

An app with a `ScrollHeader` also installs `expo-blur`, and an app that calls `appVersion`
installs `expo-application`:

```bash
pnpm expo install expo-blur expo-application
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency                    | version |
| ---------------------------------- | ------- |
| `heroui-native`                    | ^1.0.0  |
| `react`                            | ^19.0.0 |
| `react-native`                     | >= 0.88 |
| `react-native-gesture-handler`     | ^3.0.0  |
| `react-native-keyboard-controller` | ^1.21.0 |
| `react-native-reanimated`          | ^4.0.0  |
| `react-native-safe-area-context`   | ^5.0.0  |
| `react-native-worklets`            | >=0.5.0 |
| `uniwind`                          | ^1.0.0  |
| `zod`                              | ^4.0.0  |

Reanimated 4 lists `react-native-worklets` as its own peer, so an app on Reanimated 4 already
installs it, and HeroUI Native lists `react-native-gesture-handler`, so an app on HeroUI already
installs that one.

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, then the Package,
`react-native-keyboard-controller` and the three Expo SDK modules it hands over, and `expo-blur`
for a `ScrollHeader`. The Package never imports `expo-glass-effect`, `expo-haptics`, `expo-symbols`
or `expo-blur`: each SDK's peer is all of `expo`, so their versions follow the app's Expo SDK
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
The app installs Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says.

`react-native-keyboard-controller` is a native module: the app runs a prebuild and a new
development build before it starts, or the module fails as the app launches.

The app's CSS entry imports the Package's stylesheet beside HeroUI's. Uniwind scans no
`node_modules`, and the stylesheet's `@source` points it at the Package's build, so the classes the
Package's components use are compiled:

```css
/* src/global.css */
@import "tailwindcss";
@import "uniwind";

@import "heroui-native/styles";
@import "@byarcadia-app/ui/styles";
```

The app builds its `Haptics` with `createHaptics` (Haptics), and renders `UiProviders` once, in
the root layout. It nests the providers of the app's root, outermost first: react-native-gesture-handler's
`GestureHandlerRootView`, which a toast's swipe needs, `ReduceMotionBridge`, keyboard-controller's
`KeyboardProvider`, `HeroUINativeProvider` and `UiProvider`:

```tsx
// src/providers/ui-providers.tsx
import { UiProviders as Providers } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router } from "expo-router";
import * as Symbols from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Easing } from "react-native-reanimated";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";

const PRESS = { scale: 0.97, duration: 160, easing: Easing.bezier(0.23, 1, 0.32, 1) };

export function UiProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Providers
      haptics={haptics}
      glassEffect={GlassEffect}
      symbols={Symbols}
      blur={Blur}
      router={router}
      labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
      onError={captureException}
      pressFeedback={PRESS}
      toastPlacement="bottom">
      {children}
    </Providers>
  );
}
```

`UiProviders` takes every prop of `UiProvider`, and `toastPlacement`, where HeroUI's toasts sit:
`top` or `bottom`, HeroUI's `top` when absent. Under Reduce Motion it sets HeroUI's
`animation: "disable-all"`, so every HeroUI animation stops, the press scale with them. An app
that renders a provider of its own between these renders `UiProvider` itself, inside
`HeroUINativeProvider`, which renders inside `KeyboardProvider`.

The safe-area insets come from HeroUI: `HeroUINativeProvider` renders a `SafeAreaListener` that
feeds them to Uniwind, inside the `SafeAreaProvider` expo-router mounts. The app adds no inset
wiring of its own, and never mounts a `SafeAreaProvider`.

`labels` is the app's words for the three alert buttons: the Package ships no language. `onError` is
optional and takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, so
the app passes one straight to the other, once its `Operation` union includes `UiOperation`
([Errors](#errors)). `blur` is optional:
only `ScrollHeader` reads it, and an app without one installs no `expo-blur`.

`UiProvider` reads both of expo-glass-effect's gates once, as it mounts: neither changes while the
app runs.

`pressFeedback` is optional and sets the press of every HeroUI pressable once, for the whole app.
HeroUI's own config can only turn every animation off, and it reads the press per component, from
each one's `animation` prop. `UiProvider` takes the app's value, and the Package hands it to
[`Button`](#button), to the fallback and `plain` variant of `IconButton`, to
`CapsuleButton`'s fallback and to a `ScrollHeader` title that takes a tap.

| field      | what it does                                                        |
| ---------- | ------------------------------------------------------------------- |
| `scale`    | the scale while pressed, such as `0.97`                             |
| `duration` | the milliseconds to that scale and back                             |
| `easing`   | a Reanimated easing; HeroUI's `Easing.out(Easing.ease)` when absent |

- The press has the same depth at every width. HeroUI deepens a narrow press by `300 / width`, so
  0.97 would reach 0.80 on a 44 pt button; with `pressFeedback` the Package turns that off.
- Under Reduce Motion the scale jumps without animating, as HeroUI's does: Reanimated's
  `ReduceMotion.System`, which `ReduceMotionBridge` keeps live.
- Liquid Glass keeps its own native press: `IconButton` and `CapsuleButton` on glass take none.
- Without `pressFeedback`, each pressable presses as HeroUI does by default: 0.985 over 300 ms,
  deepened by width.
- `UiProvider` reads the three fields, not the object, so an object written inline re-renders no
  pressable.

<!-- /README.md#setup -->

<!-- README.md#iconsymbol -->

## IconSymbol

`<IconSymbol name size weight color />` renders an SF Symbol through the app's `SymbolView`, tinted
with a HeroUI theme colour. `tintColor` is a native prop no class reaches, so the Package reads the
colour's value with HeroUI's `useThemeColor`, and the symbol follows the theme and its colour
scheme.

```tsx
<IconSymbol name="checkmark" size={18} color="accent" />
```

| prop     | default        | what it does                              |
| -------- | -------------- | ----------------------------------------- |
| `name`   | required       | the SF Symbol name                        |
| `size`   | `24`           | the point size, scaled natively           |
| `weight` | `"regular"`    | the symbol's weight                       |
| `color`  | `"foreground"` | a HeroUI `ThemeColor`, never a raw colour |

<!-- /README.md#iconsymbol -->

<!-- README.md#button -->

## Button

`Button` is HeroUI's `Button`, its props untouched, with the provider's `haptics.light()` on each
press, before the app's `onPress`. `Button.Label` is HeroUI's, beside it. A filled call to action
is a moment worth feeling; the app imports `Button` from `@byarcadia-app/ui`, never from
`heroui-native`.

```tsx
<Button onPress={() => router.push("/post/new")}>
  <Button.Label>{t("home.cta")}</Button.Label>
</Button>
```

- A disabled button takes no press, so it plays no haptic.
- The haptic plays through the app's `Haptics`, behind the app's own haptics switch.
- `IconButton` plays its own haptic, by size, and `CapsuleButton` the `light` one; neither wraps
  `Button`.
- `onPress` takes a function alone: HeroUI's prop also admits a Reanimated `SharedValue`, which
  nothing calls.
- It presses at the app's [`pressFeedback`](#setup). An `animation.scale` object on the call site
  merges over it field by field, its `timingConfig` too; `highlight` and `ripple` pass as given.
  `animation={false}`, `"disabled"`, `"disable-all"`, `scale: false` and `feedbackVariant="none"`
  turn the press off.

<!-- /README.md#button -->

## References

- [`references/screen-layout.md`](references/screen-layout.md): open it when the app adds or changes a screen: its shape, side insets, scrolling, `ScrollHeader`, keyboard and traps.
- [`references/buttons-and-icons.md`](references/buttons-and-icons.md): open it when the app adds a close, back or floating button, a word in the chrome, a glass control of its own, a `BackHeader` or a `goBackOrHome`.
- [`references/alerts-and-writes.md`](references/alerts-and-writes.md): open it when the app shows an Alert, guards a write behind a tap, shows an undo toast, or adds onboarding or a deep link through a first-run gate.
- [`references/settings.md`](references/settings.md): open it when the app adds a settings screen, a row or a switch row, the help card, the usage switch or the footer, a screen of a page sheet, a rate, share or contact-support row, an Acknowledgements screen or a licence's text, or a crash screen.
- [`references/haptics.md`](references/haptics.md): open it when the app adds a haptic, a haptics switch or a call of `expo-haptics`.
- [`references/color-scheme.md`](references/color-scheme.md): open it when the app adds a colour scheme picker, reads the scheme, calls `Uniwind.setTheme`, or reads a palette colour for a native prop.
- [`references/accessibility.md`](references/accessibility.md): open it when the app gates motion or glass on Reduce Motion or Reduce Transparency, or renders `ReduceMotionBridge`.
- [`references/swipe-pager.md`](references/swipe-pager.md): open it when the app adds onboarding or other pages a person swipes through, or a view on such a page that keeps its own touches.
- [`references/dynamic-type-and-springs.md`](references/dynamic-type-and-springs.md): open it when a screen lays out differently at the accessibility text sizes, stacks a row's values, or moves something by a spring after a gesture.

<!-- README.md#errors -->

## Errors

Every `onError` of the Package takes `(cause, { operation })`, and `operation` is a
`UiOperation`: a tag `ui.<unit>.<event>`, the export that reports, then the app's callback that
threw, named without `on`, or the call that failed. An app's
`Operation` union includes `UiOperation` whole, so its `captureException` fits each `onError` and a
new tag in a later version reaches its type check:

```ts
// src/infra/error-reporting/operation.ts
import type { UiOperation } from "@byarcadia-app/ui";

export type Operation = "database.migrate" | "person.create" | UiOperation;
```

| `operation`                                          | when                                                                                                                                          | without `onError` |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `ui.haptics.light` … `ui.haptics.selection`          | expo-haptics rejects a haptic; to `createHaptics`' `onError`                                                                                  | dropped           |
| `ui.reduceMotion.read`, `ui.reduceTransparency.read` | iOS rejects the read of the setting                                                                                                           | dropped           |
| `ui.scrollHeader.titleArrivedChange`                 | `ScrollHeader`'s `onTitleArrivedChange` throws                                                                                                | rethrown later    |
| `ui.openOutside.open`                                | iOS cannot open `openOutside`'s page, or `HelpSection`'s Rate                                                                                 | dropped           |
| `ui.openMail.unavailable`                            | `openMail`'s `onUnavailable` throws                                                                                                           | rethrown later    |
| `ui.helpSection.share`                               | the share sheet of `HelpSection`'s Share rejects                                                                                              | dropped           |
| `ui.usageSwitch.turnOn`, `ui.usageSwitch.turnOff`    | `UsageSwitch`'s `onTurnOn` or `onTurnOff` rejects                                                                                             | rethrown later    |
| `ui.undoToast.undo`                                  | `UndoToast`'s `onUndo` throws                                                                                                                 | rethrown later    |
| `ui.acknowledgements.load`                           | `createAcknowledgements`' `load` rejects or throws, or the schema refuses the list; to its own `onError`, once for every screen that reads it | rethrown later    |

A write `useGuardedWrite` guards is the one failure the Package also shows the person a notice for:
it reaches `UiProvider`'s `onError` with the write's own name, the operation the app passes the
hook, beside the `UiOperation` tags. A haptic goes to the `onError` of `createHaptics`; the
Acknowledgements list, `openMail` and `openOutside` to the `onError` each takes, which a component
of the Package fills from `UiProvider`'s; every other tag to `UiProvider`'s. A rejection dropped
without `onError` is the platform's answer, which nobody awaits; a throw of the app's own callback
is rethrown on a later task. A throw from any `onError` is rethrown on a later task, never lost and
never an unhandled rejection. React Native's global handler treats a rethrow as fatal, and in a
release build it ends the app once Sentry has sent the event, so pass `onError` in production.
`ScreenLayout`, `CrashScreen`, `SettingsSection`, `AppFooter`, `UndoToast`, `usePaletteColor`, `usePaletteColors`,
`useKeyboardSqueeze`, `useScreenScroll`, `useSheetTitle`, `useLargeTitle`, `useIsAx`,
`useStacked` and the functions `springConfig`, `springStep`, `isAtRest`, `showNotice`, `showDestructiveConfirm`, `goBackOrHome`, `createRedirectSystemPath`,
`appVersion`, `reviewUrl`, `storeUrl`, `supportMailUrl`, `openMail`, `openOutside` and
`createAcknowledgements` read nothing from `UiProvider`; the Acknowledgements screens read it through
`SettingsSheet`; a `SettingsRow` reads it for its `icon` or
its ↗ alone. Any other component or hook used outside it throws on its first render:
`IconButton is used outside UiProvider. Render UiProvider once, inside HeroUINativeProvider in the
root layout.` It is a setup error for the developer, never shown to the person. `ScrollHeader`
throws two more on its first render: outside a floating `ScreenLayout` header,
`ScrollHeader is used outside a floating ScreenLayout header.`, and with no `blur` in `UiProvider`,
`ScrollHeader needs the app's expo-blur.` It throws a third on any render whose
`titleArrivalOffset` is negative, `NaN` or infinite, a setup error too, naming the value it got:
`ScrollHeader's titleArrivalOffset is -1. Pass the scroll at which the title starts to arrive: a
finite number of points, 0 or more.` `useScreenScroll` throws anywhere but in the child of a
`scrolls="child"` `ScreenLayout`: `useScreenScroll is used outside a ScreenLayout with
scrolls="child".`

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/ui/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/ui@<version>`. While the Package is 0.x,
   each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
