---
name: byarcadia-app-ui
description: "@byarcadia-app/ui: the layer an iOS Expo Router app builds on HeroUI Native, from screen frame and glass buttons to haptics and colour scheme. Use when the app adds a screen, a footer CTA, a safe-area inset, a header that blurs over scrolling content, a close, back or floating button, an SF Symbol, an Alert, a guarded write, onboarding, a swipe pager, a deep link, a haptic, a colour scheme picker, a settings row, switch or sheet, a rate, share or contact-support link, an Acknowledgements or licences screen, a crash screen, or an empty, failed or other Screen State; when it gates motion or glass on Reduce Motion or Reduce Transparency, lays a row out at the accessibility text sizes, moves something by a spring or animates an entrance, work in progress or a success; when it imports HeroUI's Button or sets up its stylesheet or provider; or when it bumps @byarcadia-app/ui to a version with breaking changes."
---

# @byarcadia-app/ui

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/ui`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

Take the Package's export in place of code of the app's own:

- A screen or a page sheet: `ScreenLayout`, whose slots take the insets and the keyboard; a blurred
  header over scrolling content: `ScrollHeader`. No `useSafeAreaInsets().right` or `px-safe` of the
  app's own.
- The root layout's providers: `UiProviders`.
- A close, back or floating button: `IconButton`; a word in the chrome: `CapsuleButton`; other glass
  chrome: `GlassChromeDisc`; a labelled button: `Button`, not HeroUI's; an SF Symbol: `IconSymbol`.
- A back row or a back that a deep link may strand: `BackHeader`, `goBackOrHome`.
- A notice or a destructive confirm: `useAlerts`, not `Alert.alert`; a write behind a tap:
  `useGuardedWrite`; an undoable removal: `UndoToast`; onboarding and deep links: `FirstRunGate`, with no conditional wrapper in the root layout.
- Pages a person swipes through: `SwipePager`, not a `ScrollView` with `pagingEnabled`.
- A settings screen: `SettingsSection` and its rows, `SettingsSheet`, `HelpSection`, `LanguageRow`,
  `UsageSwitch` and `AppFooter`; licences: the Acknowledgements screens; a crash: `CrashScreen`.
- An empty, failed or other Screen State, on a screen or in a list: `ScreenState`, not a centred
  `View` of the app's own.
- A haptic: `createHaptics`, not `expo-haptics`; the colour scheme: `createColorScheme`, not
  `Uniwind.setTheme`.
- Reduce Motion, Reduce Transparency, large text and springs: `useReduceMotion`,
  `useReduceTransparency`, `useIsAx`, `useStacked` and `springConfig`.
- A view that enters, breathes while work goes on or marks a success: `EntranceMotion`,
  `WorkingMotion` and `SuccessMotion`, not an animation of the app's own.
- An element an automation tool drives: its `testID`, not its translated label.
- A palette colour for a native prop: `usePaletteColor`, not `useCSSVariable` parsed by hand; the app's error tags: `UiOperation`, whole.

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
   expo-router's `router` and `HeaderShownContext` as `headerShownContext`, the translated `labels` of the alert buttons, if the app reports
   errors its `onError`, if its design sets one press, `pressFeedback`, and where its toasts sit,
   `toastPlacement`. Add `UiOperation` to the app's `Operation` union. Drop the app's own
   `GestureHandlerRootView`, `KeyboardProvider`, `HeroUINativeProvider` and `ReduceMotionBridge`.
6. Replace each glass button with `IconButton`, each `SymbolView` with `IconSymbol`, each HeroUI
   `Button` with the Package's, and each hand-built back row with `BackHeader`, which takes the
   translated label of its button. Give each screen a `ScreenLayout` with the `padding` of its
   shape, and move its CTA into `footer`. Replace each hand-built blur band over a floating header
   with `ScrollHeader`, and drop the `scrollOffset` that fed it. Pass `useScreenOptions()` to each
   `Stack` as its `screenOptions`.
7. Create the app's colour scheme with `createColorScheme`, call `applyStoredColorScheme()` in the
   root layout, as `references/color-scheme.md` shows. `UiProviders` renders `ReduceMotionBridge`.
8. Replace each `Alert.alert` with `useAlerts`, each hand-rolled in-flight flag around a write with
   `useGuardedWrite<Operation>`, and each `router.back()` with `goBackOrHome`. For a first-run flow, make the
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

Reanimated 4 brings `react-native-worklets`, HeroUI Native the gesture handler.

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

Install HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says,
then the packages of Install. The Package never imports `expo-glass-effect`,
`expo-haptics`, `expo-symbols` or `expo-blur`
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
`react-native-keyboard-controller` is native: rebuild the development build.

Import the stylesheet beside HeroUI's, so Uniwind compiles the classes the Package uses:

```css
/* src/global.css */
@import "tailwindcss";
@import "uniwind";

@import "heroui-native/styles";
@import "@byarcadia-app/ui/styles";
```

Build the app's `Haptics` with `createHaptics`, and render `UiProviders` once in the root layout,
in place of the gesture root, `ReduceMotionBridge`, `KeyboardProvider` and `HeroUINativeProvider`:

```tsx
// src/providers/ui-providers.tsx
import { UiProviders as Providers } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router } from "expo-router";
import { HeaderShownContext } from "expo-router/react-navigation";
import * as Symbols from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";

export function UiProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Providers
      haptics={haptics}
      glassEffect={GlassEffect}
      symbols={Symbols}
      blur={Blur}
      router={router}
      headerShownContext={HeaderShownContext}
      labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
      onError={captureException}>
      {children}
    </Providers>
  );
}
```

<!-- /README.md#setup -->

## Topic files

- [`references/providers.md`](references/providers.md): open it when the app renders or changes `UiProviders` or `UiProvider`, or a component throws outside them.
- [`references/screen-layout.md`](references/screen-layout.md): open it when the app adds or changes a screen: its shape, side insets, scrolling, `ScrollHeader`, keyboard and traps.
- [`references/native-options.md`](references/native-options.md): open it when a screen sets a native header's title, back button, search field or blur, or presents a form sheet.
- [`references/buttons-and-icons.md`](references/buttons-and-icons.md): open it when the app adds a button, an SF Symbol, a word in the chrome, a glass control of its own, a press, a test id, a `BackHeader` or a `goBackOrHome`.
- [`references/alerts-and-writes.md`](references/alerts-and-writes.md): open it when the app shows an Alert, guards a write behind a tap, shows an undo toast, or adds onboarding or a deep link through a first-run gate.
- [`references/settings.md`](references/settings.md): open it when the app adds a settings screen, a row or a switch row, the help card, the usage switch, the footer, a screen of a page sheet, a rate, share or contact-support row, or a crash screen.
- [`references/acknowledgements.md`](references/acknowledgements.md): open it when the app adds an Acknowledgements screen, a licence's text or a list of the works it is built on.
- [`references/haptics.md`](references/haptics.md): open it when the app adds a haptic, a haptics switch or a call of `expo-haptics`.
- [`references/color-scheme.md`](references/color-scheme.md): open it when the app adds a colour scheme picker, reads the scheme, calls `Uniwind.setTheme`, or reads a palette colour for a native prop.
- [`references/accessibility.md`](references/accessibility.md): open it when the app gates motion or glass on Reduce Motion or Reduce Transparency, or renders `ReduceMotionBridge`.
- [`references/screen-states.md`](references/screen-states.md): open it when a screen, or a part of one such as a list, shows an empty, failed, offline, locked or other Screen State in place of its content.
- [`references/swipe-pager.md`](references/swipe-pager.md): open it when the app adds pages a person swipes through, or a view on such a page that keeps its own touches.
- [`references/dynamic-type-and-springs.md`](references/dynamic-type-and-springs.md): open it when a screen lays out differently at the accessibility text sizes, stacks a row's values, or moves something by a spring.
- [`references/motions.md`](references/motions.md): open it when the app adds an entrance, a loop for work in progress or a success motion.
- [`references/testing.md`](references/testing.md): open it when the app tests a screen that renders the Package.

<!-- README.md#errors -->

## Errors

Every `onError` takes `(cause, { operation })`, as `error-reporting`'s `captureException` does.
`operation` is a `UiOperation`, a tag `ui.<unit>.<event>`: include that type whole in the app's
`Operation` union.

| `operation`                           | when                                | without `onError` |
| ------------------------------------- | ----------------------------------- | ----------------- |
| `ui.haptics.*`                        | expo-haptics rejects a haptic       | dropped           |
| `ui.reduce{Motion,Transparency}.read` | iOS rejects the read                | dropped           |
| `ui.scrollHeader.titleArrivedChange`  | `onTitleArrivedChange` throws       | rethrown          |
| `ui.openOutside.open`                 | iOS cannot open a page or Rate      | dropped           |
| `ui.openMail.unavailable`             | `onUnavailable` throws              | rethrown          |
| `ui.helpSection.share`                | the share sheet rejects             | dropped           |
| `ui.languageRow.open`                 | iOS cannot open Settings            | dropped           |
| `ui.usageSwitch.turn{On,Off}`         | `onTurnOn` or `onTurnOff` rejects   | rethrown          |
| `ui.swipePager.pageChange`            | `onPageChange` throws               | rethrown          |
| `ui.undoToast.undo`                   | `onUndo` throws                     | rethrown          |
| `ui.acknowledgements.load`            | `load` fails or the list is invalid | rethrown          |

The person sees only a failed `useGuardedWrite` as a notice, and `onError` gets the operation the
app passed the hook. A haptic goes to the `onError` of `createHaptics`; `createAcknowledgements`, `openMail` and `openOutside` each take
their own; every other tag goes to `UiProvider`'s. A "rethrown" throw, and a throw of any
`onError`, is raised on a later task, which ends a release build, so pass `onError` in production.

Outside `UiProvider`, a component or hook throws a setup error, as do a
misplaced `ScrollHeader` or `useScreenScroll`, a blurless `ScrollHeader`, and a bad
`titleArrivalOffset`.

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

### `ScreenLayout` with no root view

The version that exports `useScreenOptions` draws no root view in `ScreenLayout`.

1. Pass `headerShownContext={HeaderShownContext}`, from `expo-router/react-navigation`, to
   `UiProviders` or `UiProvider`. `ScreenLayout` now throws outside it, in the app's tests too.
2. Give each `Stack` the background: `screenOptions={{ ...useScreenOptions(), ...yours }}`.
3. `className` paints the scroll view, or the content that does not scroll, no longer a root behind
   every slot. Move a class that laid out the root, such as a padding, to
   `contentContainerClassName`.
4. `testID` names the same element as `className`, so a test that measures or queries the screen's
   root finds the scroll view.
5. Under `scrolls="child"`, spread `useScreenScroll()` on the child scroll view. It replaces
   `headerReserve` with `contentContainerStyle`, and hands over `contentContainerClassName`, the
   footer's `style`, `className` and `testID`, which no view around the child takes.

### `ScreenLayout` content under a native header

The version that exports `BarVariant` does not grow the content of `ScreenLayout`'s own scroll view
under a native header. For each such screen, look for a `flex-1`, `mt-auto` or `justify-center` that
fills or centres it, and pass `contentContainerClassName="grow"`: the content fills, and the screen
scrolls by iOS's insets. A screen that must stay still under an opaque bar takes `scrolls={false}`
instead ([Native headers](references/screen-layout.md#native-headers)). Remove a `grow-0` that kept a
short screen still.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
