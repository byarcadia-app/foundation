# Providers

Part of the `byarcadia-app-ui` skill. Read it to render or change `UiProviders` or `UiProvider`, their props, to give the app's headers a soft edge, or to find why a component throws outside them.

## Contents

- [UiProviders and UiProvider](#uiproviders-and-uiprovider)
- [Toasts above a tab bar](#toasts-above-a-tab-bar)
- [The edge of the headers](#the-edge-of-the-headers)
- [What reads UiProvider](#what-reads-uiprovider)

## UiProviders and UiProvider

`UiProviders` nests the providers of the app's root, outermost first: react-native-gesture-handler's
`GestureHandlerRootView`, which a toast's swipe needs, `ReduceMotionBridge`, keyboard-controller's
`KeyboardProvider`, `HeroUINativeProvider` and `UiProvider`. It takes every prop of `UiProvider`,
and `toastPlacement`, where HeroUI's toasts sit: `top` or `bottom`, HeroUI's `top` when absent,
with `toastInsets`, how far they stay from the screen's edges
([Toasts above a tab bar](#toasts-above-a-tab-bar)).
Under Reduce Motion it sets HeroUI's `animation: "disable-all"`, so every HeroUI animation stops,
the press scale with them, and a button of the Package dims while pressed instead. An app that
renders a provider of its own between these renders `UiProvider` itself, inside
`HeroUINativeProvider`, which renders inside `KeyboardProvider`.

The app renders `UiProviders` once, in its root layout:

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

The safe-area insets come from HeroUI: `HeroUINativeProvider` renders a `SafeAreaListener` that
feeds them to Uniwind, inside the `SafeAreaProvider` expo-router mounts. The app adds no inset
wiring of its own, and never mounts a `SafeAreaProvider`.

| prop                                          | what the app passes                                                                             |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `haptics`, `glassEffect`, `symbols`, `router` | its `createHaptics` result, both Expo modules whole, expo-router's `router`                     |
| `headerShownContext`                          | `HeaderShownContext` from `expo-router/react-navigation`, which `ScreenLayout` reads            |
| `labels`                                      | its words for the alert buttons `done`, `cancel` and `confirm`                                  |
| `blur`, optional                              | `expo-blur` whole; only `ScrollHeader` reads it                                                 |
| `headerEdge`, optional                        | `"soft"` for headers with [a soft edge](#the-edge-of-the-headers); `"hairline"` when absent     |
| `onError`, optional                           | `(cause, { operation })`, as `error-reporting`'s `captureException` takes                       |
| `hasPressHaptics`, optional                   | `false` to silence the haptic of each press, as [Press haptics](haptics.md#press-haptics) shows |
| `pressFeedback`, optional                     | one press for the whole app, as [Press feedback](buttons-and-icons.md#press-feedback) shows     |

The Package never imports `expo-glass-effect`, `expo-haptics`, `expo-symbols` or `expo-blur`: the
app passes each module in
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

The Package ships no language. Uniwind scans no `node_modules`, so the stylesheet's `@source` points
it at the Package's build. The Expo modules' versions follow the app's Expo SDK. Without a new
development build, `react-native-keyboard-controller` fails as the app launches. `UiProvider` reads both of expo-glass-effect's gates once, as it
mounts: neither changes while the app runs. A component of the Package that calls `openMail` or
`openOutside`, or reads the Acknowledgements list, fills their `onError` from `UiProvider`'s.

## Toasts above a tab bar

HeroUI keeps a bottom toast 6 pt above the safe area, which is where a native tab bar sits, so the
toast covers it. An app with such a bar passes both:

```tsx
<Providers toastPlacement="bottom" toastInsets={{ bottom: 90 }}>
```

`toastInsets` is HeroUI's `toast.insets`, `{ top, bottom, left, right }` in points. An edge given
there **replaces** HeroUI's distance, the safe area inset included, so the number counts from the
screen's edge; HeroUI's own doc comment calls it an addition, and its code does not add. An edge left
out keeps HeroUI's.

90 clears iOS's floating tab bar, whose top is about 84 pt from the bottom edge with a home indicator
or without one, as seen on an iPhone 18 Pro and an iPhone SE (3rd generation) on iOS 27.2. The
insets are the root's, so they hold on every screen: a toast over a screen with no tab bar sits as
high.

## The edge of the headers

`headerEdge` is how the band of every `ScrollHeader`, `SheetBand` and `SettingsSheet` ends,
those of the Acknowledgements screens included. One value covers the app:

```tsx
<Providers headerEdge="soft">
```

| `headerEdge` | what the band is                                                                    |
| ------------ | ----------------------------------------------------------------------------------- |
| `"hairline"` | the default: a blur that ends at a hairline                                         |
| `"soft"`     | the screen's own colour, which fades out across the header's foot: no line, no blur |

- `ScrollHeader`, `SheetBand` and `SettingsSheet` take a `headerEdge` of their own, which wins over
  the provider's, for one screen that differs.
- Pick `soft` in an app that also shows native bars with a soft scroll edge,
  `scrollEdgeEffects: { top: "soft" }`. Content fades out under both. Under a native bar it stays
  faintly visible behind the title; under this one it is all but gone by the title, which stays readable
  over a dark button or a large figure.
- The fade is 40 pt: full 24 pt above the header's foot, clear 16 pt below it. At rest the band is
  clear, so the fade hides nothing of the first frame, and it comes in over the first 24 pt of
  scroll, as the blur does.
- It fades into the background the `ScreenLayout`'s `className` sets, such as `bg-overlay`, or into
  `--color-background` without one, live in light and dark. With `padding="sheet"` and no
  `className` it fades into `--color-overlay`, as the sheet's footer does. A sheet on another colour,
  such as one its route's `contentStyle` sets, passes it as `className`, or the fade shows as a
  patch. A see-through `className` colour is
  drawn whole, and a clear one counts as none, so over a `background` drawing the band is plain.
- Under Reduce Transparency the band is solid with its hairline, with either value, live as the setting
  changes. It stands on the colour the fade takes, so a sheet on another colour passes it as
  `className` for either value.
- `scrollRef`'s `scrollTo` lands a point at the header's foot, inside the fade: pass a `y` 16 pt
  less, and the point is clear of it. A `keyboardBlock` as tall as the room above the keyboard
  stands at the foot too, with its top edge lightly faded.
- `ScrollHeader` needs `blur` with either value.

## What reads UiProvider

`CrashScreen`, `SettingsSection`, `AppFooter`, `UndoToast`, `usePaletteColor`,
`usePaletteColors`, `useScreenOptions`, `useKeyboardSqueeze`, `useScreenScroll`, `useSheetTitle`, `useLargeTitle`,
`useIsAx`, `useStacked` and the functions `springConfig`, `springStep`, `isAtRest`, `showNotice`,
`showConfirm`, `showDestructiveConfirm`, `goBackOrHome`, `createRedirectSystemPath`, `appVersion`, `reviewUrl`,
`storeUrl`, `supportMailUrl`, `openMail`, `openOutside` and `createAcknowledgements` read nothing
from `UiProvider`; the Acknowledgements screens read it through `SettingsSheet`; a `SettingsRow`
reads it for its `icon` or its ↗ alone. Any other component or hook used outside it throws on its
first render: `IconButton is used outside UiProvider. Render UiProvider once, inside
HeroUINativeProvider in the root layout.` It is a setup error for the developer, never shown to the
person.
