# Providers

Part of the `byarcadia-app-ui` skill. Read it to render or change `UiProviders` or `UiProvider`, their props, to give the app's headers a soft edge, or to find why a component throws outside them.

## Contents

- [UiProviders and UiProvider](#uiproviders-and-uiprovider)
- [Where a toast stands](#where-a-toast-stands)
- [The edge of the headers](#the-edge-of-the-headers)
- [What reads UiProvider](#what-reads-uiprovider)

## UiProviders and UiProvider

`UiProviders` nests the providers of the app's root, outermost first: react-native-gesture-handler's
`GestureHandlerRootView`, which a toast's swipe needs, `ReduceMotionBridge`, keyboard-controller's
`KeyboardProvider`, `HeroUINativeProvider` and `UiProvider`. It takes every prop of `UiProvider`,
and `toastPlacement`, where HeroUI's toasts sit: `top` or `bottom`, HeroUI's `top` when absent,
with `focus`, which keeps a bottom toast over what the screen in front ends with, and `toastInsets`,
how far toasts stay from the screen's edges ([Where a toast stands](#where-a-toast-stands)).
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
import { router, useIsFocused } from "expo-router";
import { HeaderShownContext } from "expo-router/react-navigation";
import * as Symbols from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";

const focus = { useIsFocused };

export function UiProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Providers
      haptics={haptics}
      glassEffect={GlassEffect}
      symbols={Symbols}
      blur={Blur}
      headerEdge="soft"
      router={router}
      headerShownContext={HeaderShownContext}
      focus={focus}
      toastPlacement="bottom"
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
| `focus`, optional                             | `{ useIsFocused }` from expo-router, for [where a toast stands](#where-a-toast-stands)          |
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

## Where a toast stands

With `focus` a bottom toast stands 6 pt over what the screen in front ends with, and the app keeps
no list of routes and no height of a bar. `focus` holds expo-router's `useIsFocused`, in an object
outside the component, since React Compiler's lint takes no hook as a prop:

```tsx
const focus = { useIsFocused };

<Providers toastPlacement="bottom" focus={focus}>
```

| the screen in front                              | what a bottom toast stands over                                        |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| a `ScreenLayout` or a `SheetFrame` with a footer | the footer, as tall as it measures                                     |
| one with no footer                               | its safe area: a native tab bar, or the home indicator                 |
| a `ScreenLayout` with a `fab`                    | the `fab`                                                              |
| one with a button pinned outside the footer      | the button, with [`useToastAnchor`](#a-button-pinned-outside-a-footer) |
| one with no frame of the Package                 | `toastInsets.bottom`, or the safe area without one                     |

- A toast that is up as a sheet opens stays over the sheet and slides to the sheet's place. It slides
  back as the sheet closes. The area that takes its taps moves with it.
- A screen says its place only while it is in front, so a tab that stays mounted moves no toast.
  With two places on one screen, such as a footer and a pinned button, the higher one holds.
- In a `SwipePager` the page that shows says its place, and the pages beside it do not.
- In a sheet that iOS fits to its content, a toast counts the inset iOS adds below the content and, in
  a `ScreenLayout`, how far iOS floats the sheet from the window's edge. A sheet that fills its detent
  counts from the window's edge alone.
- A toast at the top stays where HeroUI puts it.
- A `ScreenLayout` rendered above the routes, such as one of a gate in the root layout, where
  `useIsFocused` throws, counts as in front.
- A tab bar drawn in JavaScript is in no safe area: put `useToastAnchor` on it.
- A toast does not follow the keyboard.

### A button pinned outside a footer

`useToastAnchor()` returns a `ref` and an `onLayout` for the pinned `View`. Toasts stand over its top
edge while it is mounted on the screen in front:

```tsx
const anchor = useToastAnchor();

<View {...anchor} className="absolute inset-x-4 bottom-20">
  <StartButton />
</View>;
```

In a sheet it measures against the sheet's end, so call it in a component rendered inside the
`ScreenLayout` or the `SheetFrame`: called in the component that renders the frame, it measures
against the window, and the toast stands far too high. It measures as the view itself lays out. A
transform that moves the view, or content that grows below it, leaves the toast at the first place.

### Room under a toast

While a bottom toast is up, the screen in front makes room for the tallest one:

| the content                                                       | what it does                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| of a `ScreenLayout`, centred or short, with its end under a toast | rises until it ends clear of the toast, and goes back as the toast goes        |
| of a scrolling `ScreenLayout`, taller than the screen             | stays, and its last row scrolls clear                                          |
| of a `ScreenLayout` with `scrolls={false}`, as tall as the screen | stays, under the toast                                                         |
| of a `ScreenLayout` with `scrolls="child"`                        | scrolls clear by the `contentInset` of [`useScreenScroll()`](screen-layout.md) |
| of a `ScreenState`, on a screen, in a list or on a page           | rises inside the state, or [scrolls clear](#a-screenstate-under-a-toast)       |
| of a `ScreenLayout` with `padding="pager"`                        | stays, and a page's own scroll view takes `useToastRoom()`                     |
| of a `ScreenLayout` in a sheet that iOS fits to it                | stays, since it gives the sheet its height                                     |
| of a `fits="content"` `SheetFrame`                                | stays, and scrolls clear                                                       |
| of a `SheetFrame` the content fills                               | stays, and its own scroll view takes `useToastRoom()`                          |
| under a toast that stands over a view with `useToastAnchor`       | stays                                                                          |

Content rises only where the screen has the height over it, and under Reduce Motion it does so with
no animation. Centre it with `contentContainerClassName="justify-center"` or in one wrapper that fills
the screen. Of several children, one that fills the screen keeps them all in place. A `pt-` in
`contentContainerClassName` counts as height the content can rise into, so a header goes in `header`.
The content is measured as the toast comes and each time the screen renders, so a child that grows by
its own state while a toast is up moves with the next render. A button pinned at the end of content
that fills the screen takes `useToastAnchor`.

#### A ScreenState under a toast

A [`ScreenState`](screen-states.md#screenstate) keeps its button clear of a toast by itself, with any
`scrolls`, as a list's `ListEmptyComponent` and on a page of a `SwipePager`: the app adds no code and
no padding. Its parts rise until they end clear, 10 pt over the toast, and go back as the toast goes.
One that comes while a toast is up, as when the last row is deleted, does the same.

- The parts rise inside the state's own scroll view, under a floating or a native header. What stands
  beside the state on the screen stays.
- Where the state has too little height over its parts, as at large text, they stay and scroll clear:
  in the state, or in the screen, the fitted sheet or the list that scrolls around it. A list takes its
  room from `useScreenScroll()` or `useToastRoom()`, as it does for its rows.
- A screen that already lifts the state, or a padding of the app's own that clears the toast, counts:
  the parts rise only by what is missing.

A scroll view of the app's own takes its room from `useToastRoom()`, the points to add, 0 with no
toast:

```tsx
const bottom = useToastRoom();

<ScrollView contentInset={{ bottom }} contentInsetAdjustmentBehavior="automatic">
  {rows}
</ScrollView>;
```

The room goes on top of the bottom safe area, which `"automatic"` or a `pb-safe` of the content adds.

### toastInsets

`toastInsets` is HeroUI's `toast.insets`, `{ top, bottom, left, right }` in points. An edge given
there **replaces** HeroUI's distance, the safe area inset included, so the number counts from the
screen's edge; HeroUI's own doc comment calls it an addition, and its code does not add. An edge left
out keeps HeroUI's.

Without `focus` the insets hold on every screen, and a bottom toast covers a native tab bar unless
`bottom` clears it. 90 clears iOS's floating one, whose top is about 84 pt from the bottom edge, as
seen on an iPhone 18 Pro and an iPhone SE (3rd generation) on iOS 27.2.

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
`useToastAnchor`, `useToastRoom`, `useIsAx`, `useStacked` and the functions `springConfig`, `springStep`, `isAtRest`, `showNotice`,
`showConfirm`, `showDestructiveConfirm`, `goBackOrHome`, `createRedirectSystemPath`, `appVersion`, `reviewUrl`,
`storeUrl`, `supportMailUrl`, `openMail`, `openOutside` and `createAcknowledgements` read nothing
from `UiProvider`; the Acknowledgements screens read it through `SettingsSheet`; a `SettingsRow`
reads it for its `icon` or its ↗ alone. Any other component or hook used outside it throws on its
first render: `IconButton is used outside UiProvider. Render UiProvider once, inside
HeroUINativeProvider in the root layout.` It is a setup error for the developer, never shown to the
person.
