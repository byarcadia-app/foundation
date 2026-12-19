# @byarcadia-app/ui

The layer byArcadia's iOS apps build on [HeroUI Native](https://heroui.com/docs/native): a screen
scaffold that owns the safe-area insets, the keyboard and a footer that rides it, a floating
header whose [blur band](#scrollheader) fades in as content scrolls under it, an icon-only button
and a text capsule on iOS 26 Liquid Glass with a HeroUI fallback, an SF Symbol tinted from the
theme, HeroUI's button with a haptic on each press, a back header, the native
[notice and confirm alerts](#alerts), a [guarded write](#useguardedwrite), and the
[first-run gate](#first-run) with its deep-link guard and [`goBackOrHome`](#gobackorhome), the
[rows and sheet of a settings screen](#settings), the [help links](#help-links), a
[swipe pager](#swipepager) for onboarding, the
[Acknowledgements screens](#acknowledgements) and a [crash screen](#crashscreen).
`UiProvider` takes the app's haptics, its `expo-glass-effect` and `expo-symbols` modules, an
optional `expo-blur` module, its expo-router `router`, the words of its alert buttons and an
optional `onError`, and each component reads them from it. The Package colours only through the theme's tokens and runs on iOS alone. It
also holds the app's [haptics](#haptics), its [colour scheme](#color-scheme) and the system's
[accessibility settings](#accessibility), its [Dynamic Type](#dynamic-type) hooks and its
[spring helpers](#springs), so an app installs and imports one Package for its UI.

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

## IconButton

`<IconButton icon accessibilityLabel />` is an icon-only button on iOS 26 Liquid Glass. Glass is
for chrome that floats above content: a FAB, a close or back button, a floating toolbar. Content,
cards, forms and lists stay plain HeroUI.

```tsx
<IconButton icon="xmark" accessibilityLabel={t("close")} onPress={close} />
<IconButton size="fab" variant="accent" icon="plus" accessibilityLabel={t("add")} onPress={add} />
```

| prop                 | default     | what it does                                                          |
| -------------------- | ----------- | --------------------------------------------------------------------- |
| `icon`               | required    | the SF Symbol name, the button's whole content                        |
| `accessibilityLabel` | required    | what VoiceOver reads; nothing else describes an icon-only button      |
| `size`               | `"icon"`    | `icon`: 44 pt with a `light` haptic; `fab`: 56 pt with a `medium` one |
| `variant`            | `"default"` | `default`, `accent` or `plain`, below                                 |
| `iconWeight`         | `"regular"` | the symbol's weight                                                   |
| `isDisabled`         | `false`     | a disabled button takes no press and plays no haptic                  |
| `onPress`            |             | called after the haptic                                               |
| `className`          |             | on the glass view, or on HeroUI's `Button`                            |
| `testID`             |             | the automation id, on the pressable; see [Test ids](#test-ids)        |

The glass renders when both of expo-glass-effect's gates hold, `isLiquidGlassAvailable()` and
`isGlassEffectAPIAvailable()`, Reduce Transparency is off and the variant is not `plain`. Otherwise the button is HeroUI's `Button`:

| variant   | on glass                  | the fallback |
| --------- | ------------------------- | ------------ |
| `default` | untinted, with a hairline | `tertiary`   |
| `accent`  | tinted with the accent    | `primary`    |
| `plain`   | never glass: a bare glyph | `ghost`      |

- Below iOS 26 `GlassView` renders a transparent view, not a blur, so the fallback is a real
  button, never a bare glass view. Some iOS 26 betas ship without the glass API and crash on render
  ([expo/expo#40911](https://github.com/expo/expo/issues/40911)): the second gate guards them.
- Reduce Transparency changes while the app runs and leaves `isLiquidGlassAvailable()` true. The
  button follows it live, through `useReduceTransparency`.
- The glass takes the colour scheme Uniwind paints. `auto` would follow iOS, which disagrees with
  a stored choice that differs from the system's. A theme named anything but `dark` takes the
  light glass.
- Never wrap `GlassView` with `withUniwind` in auto mode: it claims every prop whose name ends in
  `Style`, turns `glassEffectStyle` into an array, and the effect never renders. The Package maps
  `className` onto `style` alone.
- `opacity: 0` on the glass or any ancestor kills the effect: animate a transform, never opacity.
- HeroUI's own `GlassView` is an `expo-blur` layer, not Liquid Glass.
- `plain` is legible only on the background or on a `ScrollHeader`'s band, which
  backs the glyph once content scrolls under it. It never stands over an image, or over scrolling
  content with no band behind it.
- `ghost` is the fallback's one transparent variant: HeroUI's `button.css` is unlayered, so a
  `bg-transparent` class would lose to `tertiary` in silence.
- The glass and HeroUI's `Button` each give their own press feedback; the glass skips HeroUI's
  scale animation. The fallback and `plain` press at the app's `pressFeedback`.

### CapsuleButton

`<CapsuleButton label />` is a text button in a capsule on iOS 26 Liquid Glass, for chrome that
carries a word, such as a "Now" that brings a view back to the present.

```tsx
<CapsuleButton label={t("today.now")} onPress={goNow} />
```

| prop                 | default     | what it does                                         |
| -------------------- | ----------- | ---------------------------------------------------- |
| `label`              | required    | the button's whole content, and what VoiceOver reads |
| `variant`            | `"default"` | `default` or `accent`, below                         |
| `accessibilityLabel` |             | what VoiceOver reads in place of `label`             |
| `isDisabled`         | `false`     | a disabled button takes no press and plays no haptic |
| `onPress`            |             | called after the `light` haptic                      |
| `className`          |             | on the pressable, or on HeroUI's `Button`            |
| `testID`             |             | on the pressable                                     |

It takes the same gates as `IconButton`: both of expo-glass-effect's gates and Reduce Transparency
off. Otherwise it is HeroUI's `Button`, `size="sm"`, in the same capsule:

| variant   | on glass                                                 | the fallback                |
| --------- | -------------------------------------------------------- | --------------------------- |
| `default` | untinted, with a hairline; the label in `accent`         | `tertiary`, with a hairline |
| `accent`  | tinted with the accent; the label in `accent-foreground` | `primary`                   |

- The capsule is 36 pt high, and a 4 pt `hitSlop` on each edge takes the tap target to 44 pt. A
  touch area never reaches past its view's parent, so the target is 44 pt only where the parent
  leaves 4 pt around the capsule, such as a row at least 44 pt high. On glass the pressable wraps
  the glass view for the same reason.
- The label is 15 pt semibold. It takes no icon: a symbol alone is an `IconButton`.
- There is no `plain` variant: a word with no surface behind it is a link, not chrome.

### GlassChromeDisc and useLiquidGlass

`<GlassChromeDisc size />` is the glass disc alone, for chrome that must own its outer node, such as
a HeroUI `Menu.Trigger`, which measures its child. The parent sizes it and holds the glyph; where
glass cannot render, the disc is the surface behind a hairline.

```tsx
<Menu.Trigger asChild>
  <Pressable className="size-11 items-center justify-center" accessibilityLabel={t("more")}>
    <GlassChromeDisc />
    <IconSymbol name="ellipsis" size={18} />
  </Pressable>
</Menu.Trigger>
```

`useLiquidGlass()` returns whether Liquid Glass renders now: both gates hold and Reduce
Transparency is off. The app's own chrome reads it to choose its path the way the button does.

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

## BackHeader

`<BackHeader />` is the row above a standalone screen: the back chevron, and whatever the screen
puts opposite it. The chevron is an `IconButton`, `chevron.left` and `plain` by default: a bare
glyph on the background, never over content.

```tsx
<BackHeader accessibilityLabel={t("goBack")}>
  <Text>{t("onboarding.step", { step, total })}</Text>
</BackHeader>
<BackHeader side="end" icon="xmark" variant="default" accessibilityLabel={t("close")} />
```

| prop                 | default            | what it does                                                    |
| -------------------- | ------------------ | --------------------------------------------------------------- |
| `icon`               | `"chevron.left"`   | the SF Symbol name                                              |
| `variant`            | `"plain"`          | the `IconButton` variant; `default` draws a glass disc          |
| `side`               | `"start"`          | `start`, with the slot opposite; `end`, with no slot            |
| `children`           |                    | the slot opposite the button, on the `start` side alone         |
| `accessibilityLabel` | required           | what VoiceOver reads; nothing else describes the button         |
| `fallbackHref`       | `"/"`              | where the press goes when nothing is under the screen           |
| `onPress`            | back, or a replace | replaces the router's press, where back is not a pop            |
| `testID`             |                    | the automation id of the button, as [Test ids](#test-ids) shows |

- A press is [`goBackOrHome`](#gobackorhome) with `fallbackHref` as the home href: it calls
  `router.back()` when `router.canGoBack()`, and `router.replace(fallbackHref)` otherwise.
- `side="end"` closes a surface from the right corner, such as a paywall; its type takes no
  `children`.
- The row pads a disc 16 pt from the screen's edge, and a `plain` glyph 8 pt, since the glyph sits
  inside its 44 pt box.

## Test ids

Every interactive component takes `testID` and forwards it to the native element an automation tool
reads: the accessibility identifier on iOS. `Button` passes it to HeroUI's `Button`, `IconButton`
and `CapsuleButton` put it on the pressable, glass or fallback, and `BackHeader` hands it to its
`IconButton`. `ScrollHeader`'s title takes `titleTestID`, on the button when `onTitlePress` is set.
`ScreenLayout` takes `testID` too, for the screen's root.

```tsx
<ScreenLayout padding="standalone" testID="settings.screen">
  <Button testID="settings.save" onPress={save}>
    <Button.Label>{t("save")}</Button.Label>
  </Button>
</ScreenLayout>
```

The value is `<surface>.<element>`, lowercase, in kebab-case within a part: `settings.save`,
`onboarding.step-next`, `post-editor.discard`. The surface is the screen, sheet or tab the element
stands on; the element is its role in that surface, never its label. A scenario selects by id, never
by a translated label, so a change of language or of copy never breaks it. An id repeated in a
list takes the row's key as a third part: `places.row.<id>`.

## goBackOrHome

`goBackOrHome(router, homeHref = "/")` goes back, or replaces with `homeHref` when nothing is under
the screen. A deep link opens a screen alone in the stack, where `back()` does nothing and a back
button would be dead. `useGoBackOrHome(homeHref = "/")` returns it bound to the router
`UiProvider` holds:

```tsx
const goBackOrHome = useGoBackOrHome("/(app)/(tabs)");

<Button onPress={goBackOrHome}>
  <Button.Label>{t("cancel")}</Button.Label>
</Button>;
```

`BackHeader` calls `goBackOrHome` with its `fallbackHref`.

## Alerts

`showNotice` and `showDestructiveConfirm` open the system's own alert, not HeroUI's `Dialog`, which
VoiceOver already reads. Each takes the content and the app's `AlertLabels`; `useAlerts()` returns
both with the labels `UiProvider` holds, which is how a component calls them:

```tsx
const { showNotice, showDestructiveConfirm } = useAlerts();

showNotice({ title: t("saveFailed"), message: t("tryAgain") });
showDestructiveConfirm({
  title: t("deleteEntry"),
  confirmText: t("delete"),
  onConfirm: () => deleteEntry(id),
});
```

| content       | default                           | what it does                          |
| ------------- | --------------------------------- | ------------------------------------- |
| `title`       | required                          | the alert's title                     |
| `message`     |                                   | the text under it                     |
| `dismissText` | `labels.done`, or `labels.cancel` | the button that backs out             |
| `onDismiss`   |                                   | runs when that button is pressed      |
| `confirmText` | `labels.confirm`                  | the destructive button (confirm only) |
| `onConfirm`   |                                   | runs on it (confirm only)             |

- `confirmText` is always the button that acts, drawn as destructive.
- `onConfirm` is synchronous: a rejected promise there reports nothing and shows nothing. Do the
  async work in the caller, inside [`useGuardedWrite`](#useguardedwrite).
- A notice has one button, `dismissText`; a confirm has two.

## useGuardedWrite

`useGuardedWrite(operation, notice)` returns a function that runs one write at a time and reports
and shows what a failed one did:

```tsx
const guard = useGuardedWrite("saveEntry", { title: t("saveFailed"), message: t("tryAgain") });

<Button onPress={() => guard(() => saveEntry(draft))}>
  <Button.Label>{t("save")}</Button.Label>
</Button>;
```

- A second call while one is in flight does nothing. The guard is a ref, not state: two taps in one
  frame both see the render before `isDisabled` lands, and only a ref closes that frame.
- The guard belongs to one hook instance, not to a screen. Two `useGuardedWrite` calls on one
  screen each run their own write at once; share one guard to share one write in flight.
- A write that throws calls the app's `onError(cause, { operation })` from `UiProvider`, then shows
  `notice` as a [notice](#alerts). Without an `onError` it only shows the notice.
- A throw from `onError` does not skip the notice, and the promise from the guard still settles.
  The error is rethrown on a later task, where React Native's global handler, and Sentry with it,
  receives it.
- After the failure the next call runs: a tap retries.

## First run

`FirstRunGate` and `createRedirectSystemPath` keep a launch from rendering past a first-run flow
such as onboarding. The app passes its flag as a synchronous read, such as an MMKV `getBoolean`; the
Package reads no storage.

`FirstRunGate` is the index route, not a wrapper in the root layout, which would hold the splash
screen. It reads the flag once and replaces with `homeHref` or `firstRunHref`, once, also under
StrictMode, on the router `UiProvider` holds, and renders nothing. Its layout effect queues the
replace as early as React allows; expo-router runs the queue in an effect, so the replace lands
after the first commit:

```tsx
// src/app/index.tsx
export default function Index() {
  return (
    <FirstRunGate
      isComplete={() => store.getBoolean("onboardingComplete") ?? false}
      firstRunHref="/(app)/(onboarding)/intro"
      homeHref="/(app)/(tabs)"
    />
  );
}
```

`createRedirectSystemPath` is the guard for `+native-intent.tsx`. Every URL from outside the app
passes it before it routes, a plain launch too, so a link cannot render past the gate. It reads the
flag for each link and never subscribes:

```tsx
// src/app/+native-intent.tsx
export const redirectSystemPath = createRedirectSystemPath({
  isComplete: () => store.getBoolean("onboardingComplete") ?? false,
  gateHref: "/",
});
```

| link                     | before the first run                    | after it |
| ------------------------ | --------------------------------------- | -------- |
| cold (`initial` is true) | `gateHref`, the route of `FirstRunGate` | the path |
| warm (the app is open)   | dropped (`null`)                        | the path |

A warm link is dropped because `gateHref` would stack the first run over the screen on show.
`+native-intent.tsx` runs outside React, so the guard takes no router.

## ScreenLayout

`<ScreenLayout padding />` is a screen's frame: the safe-area insets of its shape, the keyboard, and
the slots around the content. A screen computes no inset of its own.

```tsx
<ScreenLayout
  padding="standalone"
  header={<BackHeader accessibilityLabel={t("goBack")} />}
  footer={<SaveButton onPress={save} />}
  background={<Glow />}>
  <EntryForm />
</ScreenLayout>
```

| prop                        | default  | what it does                                                          |
| --------------------------- | -------- | --------------------------------------------------------------------- |
| `padding`                   | required | the screen's shape, below; a default would be wrong on every other    |
| `scrolls`                   | `true`   | `true`, `false` or `"child"`, below                                   |
| `header`                    |          | pinned above the content, outside the scroll area                     |
| `headerMode`                | `"flow"` | `flow`: a row above the content; `floating`: over it                  |
| `scrollOffset`              |          | a shared value that takes the content's vertical scroll offset        |
| `scrollRef`                 |          | takes the scaffold's scroll view, to scroll to a point; below         |
| `onContentSizeChange`       |          | called with the content's width and height on each change             |
| `footer`                    |          | pinned below the content, outside the scroll area; rides the keyboard |
| `keyboardBlock`             |          | a ref on the block kept whole above the lifted footer, below          |
| `fab`                       |          | floating chrome at the bottom right, above every other slot           |
| `background`                |          | a layer behind the content and every other slot                       |
| `className`                 |          | on the screen's root, which paints `bg-background`                    |
| `contentContainerClassName` |          | merged over the content's classes                                     |
| `footerClassName`           |          | merged over the footer's gutter, never its inset                      |
| `testID`                    |          | on the screen's root                                                  |

`header`, `footer`, `fab` and `background` are props, never children: a child scrolls away with
the content. The content stacks its children 24 pt apart (`gap-6`).

### The screen shapes

`padding` picks one whole class literal per axis. Under a `footer` the content's bottom inset
becomes a 16 pt gap, and the footer takes the inset:

| `padding`    | the screen                         | content                                   | under a footer | footer                        | FAB                     |
| ------------ | ---------------------------------- | ----------------------------------------- | -------------- | ----------------------------- | ----------------------- |
| `tabbed`     | a tab, above the tab bar           | `px-4 pt-safe-offset-4 pb-safe-offset-24` | `pb-4`         | `px-4 pt-4 pb-safe-offset-24` | `bottom-safe-offset-24` |
| `standalone` | a pushed or modal screen           | `px-4 pt-safe-offset-4 pb-safe-offset-8`  | `pb-4`         | `px-4 pt-4 pb-safe-or-4`      | `bottom-safe-offset-8`  |
| `pager`      | the route that holds a pager       | `pt-safe-offset-4`                        | no bottom      | `px-6 pt-4 pb-safe-or-6`      | `bottom-safe-offset-8`  |
| `step`       | a page inside that pager, 24 pt in | `px-6 pb-safe-offset-8`                   | `pb-4`         | `px-6 pt-4 pb-safe-or-6`      | `bottom-safe-offset-8`  |
| `sheet`      | a page sheet                       | `px-4 pb-safe-offset-8`                   | `pb-4`         | `px-4 pt-4 pb-safe-or-4`      | `bottom-safe-offset-8`  |

- `pager` has no gutter and no bottom inset: padding between a route's root and its pager breaks
  the pages' edge-to-edge layout. Its footer carries the gutter instead. Each page takes `step`.
- `step` has no top inset: the header above its pager took it.
- A `flow` header sits at the bare top inset, `pt-safe`, and the content below it drops its own.
- `sheet` has no top inset, and neither has its header, flow or floating: a page sheet starts below
  the status bar, but the safe area inside it is still the window's, so `pt-safe` would put the
  header about 59 pt below the sheet's top edge. Its bottom is `standalone`'s: the sheet reaches the
  home indicator.

### The side insets

Some devices have a safe area with side insets. On iPhone Duo the status bar and the Dynamic Island
run down the trailing edge: the right inset is 84 pt and the top inset is 0. Every slot stands
clear of the side insets, in every shape: the header, the content, the footer and the FAB. Each
slot takes the left and right insets as a margin, over its full height, so no control in it lies
under the system UI.

- A gutter adds to the side inset. The shape's gutter, and a gutter an app passes in
  `contentContainerClassName` or `footerClassName`, such as `px-6`, are padding inside the margin:
  the content starts 24 pt inside the inset, not 24 pt from the screen's edge. An app passes a
  gutter, never a side inset of its own.
- `pager`'s content takes no side inset, so its pages run edge to edge. Each `step` page takes it.
- The content's margin lands on the scaffold's content container, so its scroll view still runs to
  the screen's edges and a drag beside the content still scrolls. Under `scrolls={false}` it lands
  on the content's view, and under `scrolls="child"` on the frame of the child scroll view, so the
  child's content container takes only `screenContentClasses`.
- What paints behind the slots runs to the screen's edges: the `background`, a `ScrollHeader`'s
  band, and the footer's fade and keyboard layer.
- A `sheet` takes only its own overlap with the side insets. Inside a page sheet the safe area is
  still the window's, so a page sheet on a wide window reads the window's 84 pt though it stands far
  from the status bar. iOS centres a sheet in the window, so the scaffold takes the sheet's width
  from its layout and pads each side by how far the centred sheet runs under that side's inset: on
  iPhone Duo's outer display, a sheet at x 8–458 in a window 466 pt wide pads its right side by
  76 pt. React Native's `measureInWindow` cannot place a sheet: it measures from its own view tree,
  which puts the sheet at the window's left edge. Until the sheet is laid out, it takes no inset.
  Only `padding="sheet"` does this: every other shape takes the window's insets, so a screen in a
  page sheet takes `sheet`.
- On a device with no side inset, such as an iPhone in portrait, no slot takes a margin.

### Scrolling

- `scrolls` defaults to `true`: the content scrolls in keyboard-controller's
  `KeyboardAwareScrollView`, which keeps a focused input above the keyboard.
- `scrolls={false}` suits a screen that must not move, such as a pager or a centred empty state.
  The content's insets land on a plain view.
- `scrolls="child"` suits content that is itself the scroll view, such as a list. The scaffold
  renders no scroll view and applies no top or bottom inset and no gutter: a frame with them would
  clip what scrolls inside it. The child's frame takes only the
  [side insets](#the-side-insets). The child carries `screenContentClasses(padding, { flowHeader, footer })` on its
  content container: the padding the scaffold puts on its own content. `flowHeader` drops the top
  inset, which the header row takes; `footer` swaps the bottom inset for the gap.

```tsx
<ScreenLayout
  padding="standalone"
  scrolls="child"
  header={<BackHeader accessibilityLabel={t("goBack")} />}>
  <FlatList
    data={entries}
    renderItem={renderEntry}
    contentContainerClassName={screenContentClasses("standalone", { flowHeader: true })}
  />
</ScreenLayout>
```

`headerMode="floating"` lays the header over the content, which reserves the header's measured
height and passes under it as it scrolls. It suits content meant to run under the chrome. Its
header is a [`ScrollHeader`](#scrollheader), whose band backs a `plain` glyph, or a row of glass
buttons; a `plain` glyph never floats over content with no band behind it. `scrollOffset` takes the
content's offset, for a header of the app's own that reacts to it.

Under `scrolls="child"` the scroll view is the child's, so the scaffold hands it what it would put
on its own: `useScreenScroll()`, called in the child, returns `{ onScroll, headerReserve }`.
`onScroll` is a Reanimated scroll handler, so the child is an `Animated.FlatList` or an
`Animated.ScrollView`; it feeds `scrollOffset` and a floating header's band. `headerReserve` is the
style that reserves a floating header's measured height, for the child's content container:
`undefined` under a flow header, and until the header is measured, so the first frame keeps the
shape's top inset. `useScreenScroll()` throws anywhere but in a `scrolls="child"` layout.

```tsx
function Licences() {
  const { onScroll, headerReserve } = useScreenScroll();
  return (
    <Animated.FlatList
      data={licences}
      renderItem={renderLicence}
      onScroll={onScroll}
      contentContainerClassName={screenContentClasses("sheet")}
      contentContainerStyle={headerReserve}
    />
  );
}

<ScreenLayout padding="sheet" scrolls="child" headerMode="floating" header={<SheetBar />}>
  <Licences />
</ScreenLayout>;
```

`scrollRef` takes the scaffold's own scroll view, with `scrolls` `true` alone. Its one method,
`scrollTo({ y, animated })`, lands the content's point `y`, measured from the top of the content
container, at a floating header's lower edge, or at the top of the view under a flow header; it
stops at the content's top. A screen that opens at a point waits for `onContentSizeChange` to
report content that reaches past it, or the offset clamps:

```tsx
const scroll = useRef<ScreenScrollRef>(null);
const termTop = useRef<number | null>(null);

<ScreenLayout
  padding="sheet"
  headerMode="floating"
  header={<SheetBar />}
  scrollRef={scroll}
  onContentSizeChange={(_width, height) => {
    if (termTop.current !== null && height > termTop.current) {
      scroll.current?.scrollTo({ y: termTop.current - 8, animated: false });
    }
  }}>
  <Terms
    onTermLayout={(y) => {
      termTop.current = y;
    }}
  />
</ScreenLayout>;
```

### ScrollHeader

`<ScrollHeader title onTitlePress>` is the header of a floating `ScreenLayout`. It is a blur band
that fades in as content scrolls under it, with a hairline at its foot, and a title that arrives
with the band. Its children are the row: a `BackHeader`, or the screen's own buttons. A `plain`
`IconButton` may stand in that row, on the band.

```tsx
<ScreenLayout
  padding="tabbed"
  headerMode="floating"
  header={
    <ScrollHeader title={place.name} onTitlePress={openPlaces}>
      <View className="flex-row justify-end px-2 pb-2">
        <IconButton
          icon="gearshape"
          variant="plain"
          accessibilityLabel={t("settings")}
          onPress={openSettings}
        />
      </View>
    </ScrollHeader>
  }>
  <Today />
</ScreenLayout>
```

| prop                      | default | what it does                                                         |
| ------------------------- | ------- | -------------------------------------------------------------------- |
| `children`                |         | the row, under the title                                             |
| `title`                   |         | centred on the frame, on one line; arrives with the band             |
| `titleAccessibilityLabel` |         | what VoiceOver reads for the title in place of `title`; with `title` |
| `titleTestID`             |         | the automation id of the title button, or of its text; with `title`  |
| `onTitlePress`            |         | makes the title a button; called after a `light` haptic              |
| `onTitleArrivedChange`    |         | called with `true` as the title takes over, `false` as it gives back |
| `titleArrivalOffset`      | `0`     | the scroll at which the title starts to arrive; with `title`         |

- The band reads the content's scroll offset from the `ScreenLayout` around it, so the screen wires
  no `scrollOffset` for it.
- The band reaches full opacity over the first 24 pt of scroll. Under a `BackHeader`, whose row
  ends 8 pt below its 44 pt button, content meets the button's lower edge at 8 pt of scroll, with
  the band a third in. It meets the 18 pt glyph at 21 pt, with the band nearly full. Before that the
  glyph stands on the background. A row with less padding below its buttons meets content sooner.
- The title arrives over the 56 pt of scroll after `titleArrivalOffset`: its opacity from 0 to 1,
  as it rises 8 pt. Under Reduce Motion it keeps the fade and drops the rise. The band's own fade
  takes no offset.
- `titleArrivalOffset` is where the screen's own large title is under the band, as an iOS large
  title hands over to the inline one: the large title's bottom edge, measured from the top of the
  content under the band. The content starts at the band's foot, so a point that far down the
  content meets it at that scroll. The screen measures it with `onLayout`, against the content's
  top rather than the padded container's, and leaves it at `0` until it knows it. At `0` the title
  arrives from the first point of scroll, as for a screen whose large title is its first line.
- The title takes a tap, and VoiceOver reads it, from 28 pt past `titleArrivalOffset`, half its
  way in. Below that it is inert and hidden, and it turns so again as the content scrolls back.
- `onTitleArrivedChange` hears each time the title takes over or gives back, and only then: the
  title starts out away, so the first call is `true`. A crossing of the threshold, a new
  `titleArrivalOffset` that moves the threshold across the scroll, and a title that returns past
  it are each a takeover. A title that is removed while it holds the large title gives it back,
  and the `onTitleArrivedChange` it came with hears `false`. A screen hides its own large title
  from VoiceOver while the band's holds it, without copying the threshold.
- As text the title is a heading, as an iOS navigation title is, so the Headings rotor finds it
  while the screen's large title is hidden. As a button it is a button, not a heading.
- `titleAccessibilityLabel` lands on the title's button, or on its text without `onTitlePress`. A
  title that carries a state or an action reads it the way the screen's own large title does, such
  as "My location, Warsaw, change place" over a bare "Warsaw".
- As a button the title is HeroUI's `PressableFeedback`, pressing at the app's
  `pressFeedback`.
- The title is HeroUI's `Typography`, `body-sm` in `muted` and `semibold`, on one line with an
  ellipsis. Dynamic Type grows it up to 1.3 times, as far as an iOS inline navigation title, so it
  keeps clear of the row's buttons at the largest sizes. Its `semibold` is HeroUI's
  `font-semibold`, a weight on the active family, as HeroUI's own headings take it, so the title
  has the face the app's HeroUI text has. It stays 60 pt clear of each edge, past a 44 pt button
  and the 8 pt on either side of it. As a button its target is at least 44 pt.
- The band is expo-blur's `BlurView` at intensity 24, tinted with the scheme Uniwind paints: the
  SDK's default tint follows iOS. Its opacity fades; its intensity never animates, since an animated
  intensity redraws the blur every frame.
- Under Reduce Transparency the band is solid `bg-background`, live as the setting changes.
- The band reaches the top of the screen: it climbs out of the top inset the layout pads the header
  with. In a `sheet` the layout pads it with none, so the band starts at the sheet's top edge. It
  climbs out of the [side insets](#the-side-insets) too, so it runs to the screen's edges while the
  row stands clear of them.
- Over `scrolls="child"` the band reads the offset the child's `onScroll` feeds
  ([Scrolling](#scrolling)).
- The reveal distances, the title's font scale cap, the intensity and the hairline are fixed: a
  screen sets none of them, only where the title starts to arrive.
- Outside a floating `ScreenLayout` header, or with no `blur` in `UiProvider`, it throws on its first
  render, and with a `titleArrivalOffset` that is not a finite number of points, 0 or more, on the
  render that passes it (Errors).

### The keyboard

- The footer rides the keyboard. While it is lifted its home-indicator inset collapses, so it sits
  right on the keyboard.
- The caret of a focused input stays 8 pt above the keyboard, or above the lifted footer and its
  24 pt fade.
- On a scrolling screen with a footer, the content fades into the footer over its last 40 pt while
  more scrolls below. While the keyboard is up, the footer stands on the background colour instead,
  which fades in above it.
- keyboard-controller tracks only the caret. `keyboardBlock` takes a ref on the block that holds a
  field and what belongs to it, such as a link below it. As the keyboard opens, the scaffold
  scrolls that block whole into the band between the chrome and the lifted footer. Where the band
  is shorter, `useKeyboardSqueeze()` gives the points the field gives up, as a shared value:

```tsx
function EntryField() {
  const squeeze = useKeyboardSqueeze();
  const style = useAnimatedStyle(() => ({ height: FIELD_HEIGHT - squeeze.get() }));
  return <Animated.View style={style}>{/* the field */}</Animated.View>;
}
```

Outside a `keyboardBlock`, `useKeyboardSqueeze()` reads 0.

### Traps

- `cn` cannot merge `*-safe-*` classes. The scaffold joins one whole literal per axis, so no axis
  gets two. A padding class passed on the same axis through `contentContainerClassName` or
  `footerClassName` sits beside the inset rather than replacing it: pass a gutter, never an inset.
- A CTA's footer takes `pb-safe-or-*`, never `pb-safe-offset-*`. `or` keeps the larger of the
  inset and the value: 34 pt below the button with a home indicator, and the shape's own gutter
  as a floor without one, 16 pt for `standalone` and 24 pt for `pager` and `step`.
  `offset` adds the value to the inset, to clear something else, such as the tab bar.
- The app mounts no `SafeAreaProvider`: expo-router mounts it, and `HeroUINativeProvider` feeds its
  insets to Uniwind.

## Settings

`SettingsSection`, `SettingsRow` and `SwitchRow` draw the rows of a settings screen as cards of
HeroUI's `ListGroup`. The screen that composes them, such as Settings or About, stays in the app,
with its copy and its addresses: each row takes its words through props.

```tsx
// src/modules/settings/settings-screen.tsx
<SettingsSection title={t("settings.reminders")} note={t("settings.remindersNote")}>
  <SettingsRow
    key="time"
    title={t("settings.row.time")}
    value={t("settings.morningAndEvening")}
    isStacked={isStacked}
    suffix="push"
    onPress={() => router.push("/settings/reminders")}
  />
  <SwitchRow
    key="haptics"
    label={t("settings.row.haptics")}
    hint={t("settings.row.hapticsHint")}
    icon="sparkle"
    value={isHapticsOn}
    onToggle={setHapticsOn}
  />
</SettingsSection>
```

`SettingsSection` takes an optional `title`, drawn over the card in capitals as a header, and an
optional `note` under it. A hairline separates two rows, and a `null` row drops out with its
hairline, so a row the app hides leaves no gap. Its `classNames` take `card` and `separator`, the
hairline, each [merged over ui's own](#classnames).

| `SettingsRow` prop   | default     | what it does                                                                    |
| -------------------- | ----------- | ------------------------------------------------------------------------------- |
| `title`              | required    | the row's words                                                                 |
| `variant`            | `"default"` | `link` draws the title in HeroUI's `link` colour, for an action such as Restore |
| `subtitle`           | none        | a line under the title                                                          |
| `value`, `isStacked` | none        | the value at the end of the row, or under the title when `isStacked`            |
| `icon`               | none        | an SF Symbol at the head of the row, in `accent`                                |
| `suffix`             | `"none"`    | `push`, HeroUI's chevron, for a screen of the app; `out`, a ↗, for one outside  |
| `control`            | none        | a control at the end, such as a switch, in place of the suffix                  |
| `onPress`            | none        | the tap                                                                         |
| `accessibilityRole`  | `"button"`  | `link` for a row that leaves the app, `switch` for one that toggles             |
| `classNames`         | none        | `row`, `title` and `subtitle`, each [merged over ui's own](#classnames)         |

A row that acts in place, such as "Restore purchase", takes `variant="link"` and no suffix: an
action, not a place to go. Its title reads `text-link`, HeroUI's `--link` token, which the app's
theme sets in `global.css` beside `--accent`. A palette whose accent fill is too dark for text on
its ground sets a lighter `--link` in dark; a theme that sets none draws the title in `foreground`.

```tsx
<SettingsRow key="restore" title={t("settings.row.restore")} variant="link" onPress={restore} />
```

`accessibilityLabel`, `accessibilityState` and `accessibilityHint` pass to the row. A row with a
`value` takes `isStacked` too: at an accessibility text size the value wraps under the title, and
the screen says when.

`SwitchRow` is a row that is itself the switch, as iOS Settings draws one. A tap anywhere on it, or
on the switch, calls `onToggle` with the value the person asks for, then plays the provider's
`selection` haptic, so a haptics switch turned on is felt. VoiceOver reads one switch, named by
`label`, with `hint` after its state; HeroUI's `Switch` is its picture and hides from VoiceOver.
The row shows what `value` holds, so an `onToggle` that asks first, such as for Face ID, leaves the
switch where it was until it writes.

### HelpSection, AppFooter and UsageSwitch

Three parts every Settings screen of the apps draws alike. Each takes the app's words, addresses
and values through props; the Package holds no copy, no env and no storage key. The screen that
composes them stays in the app.

```tsx
// src/modules/settings/settings-screen.tsx
import * as Application from "expo-application";

<HelpSection
  supportAddress={SUPPORT_EMAIL}
  appStoreId={env.appStoreId}
  application={Application}
  labels={{
    rate: t("settings.help.rate"),
    share: t("settings.help.share"),
    shareMessage: t("settings.help.shareMessage"),
    contact: t("settings.help.contact"),
    opensOutside: t("settings.opensOutside"),
    mailSubject: t("settings.help.subject"),
    mailBody: (version) => t("settings.help.body", { version }),
    noMail: t("settings.help.noMail"),
  }}
/>
<SettingsSection note={t("settings.usage.note")}>
  <UsageSwitch
    key="usage"
    label={t("settings.usage.title")}
    value={isAnalyticsEnabled}
    onTurnOn={turnAnalyticsOn}
    onTurnOff={turnAnalyticsOff}
  />
</SettingsSection>
<AppFooter
  application={Application}
  versionLabel={(version) => t("settings.footer.version", version)}
  maker={t("settings.footer.byArcadia")}
/>
```

`HelpSection` is a card of three rows: Rate, which opens the App Store's review page; Share, which
opens the share sheet with `shareMessage` and the App Store page; and Contact support, a mail to
`supportAddress` whose body names the version and the build. Rate and Share are not shown without
an `appStoreId`. Rate and Contact support are links that leave the app, with the ↗ and
`opensOutside` as VoiceOver's hint. With no mail account, Contact support shows a notice titled
`noMail` with the address, through `useAlerts`, its button `noMailDismiss` or `UiProvider`'s `done`.

| `HelpSection` prop | what it does                                                                           |
| ------------------ | -------------------------------------------------------------------------------------- |
| `supportAddress`   | the address Contact support writes to                                                  |
| `appStoreId`       | the app's App Store id; Rate and Share are not shown without it                        |
| `application`      | the app's `expo-application` module, for the version and build in the mail             |
| `labels`           | the rows' words, `shareMessage`, `opensOutside`, the mail's subject and body, `noMail` |

`UsageSwitch` is the "Share anonymous usage" switch, a bare row the app puts in a
`SettingsSection` of its own, with the section's `note` if it has one. It shows `value`, the stored
value, and calls `onTurnOn` or `onTurnOff`. The app's two calls write the stored value before their
first await, so the switch flips at once, and a flush that fails offline leaves it off. A rejection
of either goes to `UiProvider`'s `onError`. It takes an optional `hint`, as `SwitchRow` does.

`AppFooter` is the two lines Settings and About end with: `versionLabel`, given the installed
version and build, such as "Cardpost 1.4 (37)", and `maker`. It reads no provider.

### classNames

A part that takes a class merges it over ui's own with HeroUI's `cn`: a class takes the place of
ui's class for the same property, and a part that gets none draws as ui draws it. `cn` reads
Tailwind's own names, so:

- A size goes in brackets, such as `text-[13px]`. `cn` reads a size the app's theme names, such as
  `text-footnote`, as a colour: it drops the part's colour and leaves ui's size in the string.
- A size that replaces one with a `leading-*` of ui's own names its line height too, such as
  `text-[13px] leading-[18px]`.

### SettingsSheet

`SettingsSheet` is a screen of a page sheet such as Settings: a `ScreenLayout` with
`padding="sheet"` under a floating `SheetBand`. The band holds the glass × at the end and, on a
pushed screen, the glass back chevron at the start; the sheet's title arrives in it as the large
title scrolls under it.

A button that opens a sheet, or a screen in one, calls `router.navigate`, never `router.push`: a
double tap then opens one sheet or screen, not two.

```tsx
// src/modules/settings/reminder-screen.tsx
<SettingsSheet
  title={t("settings.reminders")}
  backLabel={`${t("common.back")}, ${t("settings.title")}`}
  closeLabel={t("common.close")}
  onClose={() => router.dismissTo("/")}
  gap="18">
  <SettingsSection>{rows}</SettingsSection>
</SettingsSheet>
```

| prop            | default  | what it does                                                                                                  |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `closeLabel`    | required | VoiceOver's label of the ×                                                                                    |
| `onClose`       | required | the ×, such as `router.dismissTo("/")`                                                                        |
| `backLabel`     | none     | VoiceOver's label of the back chevron, which goes back through `UiProvider`'s `router`; no chevron without it |
| `title`         | none     | the large title the sheet draws over the content, and the band's title                                        |
| `bandTitle`     | none     | the band's title alone, for a screen that draws its own large title                                           |
| `gap`           | `"base"` | the points between the content's children: `"14"`, `"18"`, `"20"` or `"22"`                                   |
| `classNames`    | none     | `title`, [merged over](#classnames) the large title the sheet draws from `title`                              |
| `scrolls`       | none     | `"child"` when the content is itself the scroll view                                                          |
| `keyboardBlock` | none     | a ref on the block that holds a field, kept whole above the keyboard, as `ScreenLayout`'s; not with `scrolls` |

- A screen that draws its own large title, inside `SettingsSheet`, draws `SettingsTitle`, or
  spreads the `largeTitle` props of `useLargeTitle()` on its own. They place the band's title and
  hide the large title from VoiceOver while the band's holds it. A large title inside a wrapper
  puts `onParentLayout` from `useLargeTitle()` on the wrapper, so the wrapper's offset counts.
  `SettingsTitle` takes a `className`, [merged over](#classnames) its own.
- With `scrolls: "child"`, the content is the scroll view: it carries `settingsContentClasses`, the
  sheet's gutter and bottom inset, calls `useScreenScroll()`, and draws its own large title. It
  takes no `title` or `gap`.
- A sheet of another kind, such as a picker over the app, builds its header from `SheetBand` and
  `useSheetTitle()`: spread `band` on `SheetBand`, `largeTitle` on the large title, and
  `onParentLayout` on its wrapper. `SheetBand` takes a `start` slot, such as an "Edit" button, and
  `canClose={false}` draws no × and takes no `closeLabel` or `onClose`.

## Help links

The calls behind the rows that speak to the app's maker: rate, share and contact support, which
[`HelpSection`](#helpsection-appfooter-and-usageswitch) draws. A row of the app's own calls them
itself. The app passes its App Store id, its support address and its words; the Package holds none.

```tsx
// src/modules/settings/help-section.tsx
import * as Application from "expo-application";

const contact = () => {
  const url = supportMailUrl({
    address: SUPPORT_EMAIL,
    subject: t("settings.contact.subject"),
    body: (version) => t("settings.contact.body", { version }),
    version: appVersion(Application),
  });
  void openMail(url, {
    onUnavailable: () =>
      showNotice({ title: t("settings.contact.unavailable"), message: SUPPORT_EMAIL }),
    onError: captureException,
  });
};
```

| function                    | what it does                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `appVersion(Application)`   | the installed version and build from the app's `expo-application`; `1.0` and `1` on web             |
| `reviewUrl(appStoreId)`     | the App Store page that opens on writing a review                                                   |
| `storeUrl(appStoreId)`      | the App Store page of the app, for a share                                                          |
| `supportMailUrl(mail)`      | a `mailto:` to `address` whose `body` names the version and the build, as `1.4 (37)`                |
| `openMail(url, options)`    | opens the mail, and calls `onUnavailable` when no mail account answers, such as to show the address |
| `openOutside(url, onError)` | opens a page outside the app, such as `reviewUrl`'s or a privacy policy                             |

- The Package never imports `expo-application`: the app passes its module whole, as it does its
  other Expo SDK modules.
- `openMail` resolves in either case. A phone with no mail account is no fault of the app, so the
  failure goes to `onUnavailable`, never to `onError`, and the tap is never silent.
- A share calls React Native's `Share.share` with the app's message and `storeUrl`; the Package
  adds nothing to it.

## UndoToast

A HeroUI toast with one action, such as "Removed Kate · Undo". A tap on the action hides the toast,
then calls `onUndo`. At the accessibility text sizes the action drops under the label, as a side by
side one would squeeze the label to a letter a line. `UNDO_MS`, 6000, is how long it stays.

```tsx
// src/modules/people/use-remove-person.tsx
import { UNDO_MS, UndoToast } from "@byarcadia-app/ui";
import { useToast } from "heroui-native";

const { toast } = useToast();

toast.show({
  duration: UNDO_MS,
  component: (props) => (
    <UndoToast
      {...props}
      label={t("people.removed", { name })}
      actionLabel={t("common.undo")}
      onUndo={() => void restore(removed)}
    />
  ),
});
```

It takes every prop HeroUI hands a toast's `component`, and `label`, `actionLabel` and `onUndo`.
It sets no placement of its own: it sits where `UiProviders`' `toastPlacement` puts every toast,
HeroUI's `top` when absent, so an app that shows toasts at the bottom passes `"bottom"` there.

## SwipePager

Pages side by side, for an onboarding or any flow a person swipes through. The pages follow the
finger, a third of the way past the first and the last, and settle with the 0.4 s spring that does
not bounce. A flick, 0.4 pt/ms or faster, turns one page however short
it is, and bounces slightly. A slow release lands on the nearest page.

```tsx
// src/modules/onboarding/onboarding-screen.tsx
import { SwipePager } from "@byarcadia-app/ui";
import { useAnimatedRef } from "react-native-reanimated";

const [page, setPage] = useState(0);
const sunArea = useAnimatedRef<View>();

<SwipePager
  page={page}
  onPageChange={setPage}
  claims={[{ page: 0, area: sunArea }]}
  testID="onboarding.pager">
  <ArcPage key="arc" sunArea={sunArea} />
  <BandsPage key="bands" />
  <WidgetsPage key="widgets" />
</SwipePager>;
```

- Each child is a page, as wide as the pager. VoiceOver reads the page shown alone.
- `page` is the app's: a "Continue" button sets it, and the pager settles there without calling
  `onPageChange` back. A swipe calls `onPageChange` with the page it lands on, the page it started
  from too when it lands back there. A throw from it reaches `UiProvider`'s `onError` as
  `"ui.swipePager.pageChange"`, and the pager still lands.
- A finger that moves 10 pt sideways takes the pan; one that moves 10 pt up or down first leaves it
  to a scroll view on the page.
- Under Reduce Motion the pages do not follow the finger and nothing springs: a 40 pt swipe or a
  flick turns one page, and every change of page, a swipe's or the app's, cross-fades over 200 ms.
  The fade runs with `ReduceMotion.Never`, as it is the Reduce Motion form itself.
- It renders no route and holds no words: the dots, the buttons and their labels stay in the app's
  screen.

### Claims

A view of the app's on a page, such as a slider, keeps its own touches through `claims`. Each claim
names the page the view sits on and an `AnimatedRef` set on the view. A touch that starts inside
the view's box on screen, while its page shows, never turns the page; the view's own gesture takes
it. A claim on another page, or on a view with no box on screen yet, keeps nothing.

The pager measures each claimed view as the touch begins, on the UI thread, so a view that moves,
such as one that draws in, keeps its touches wherever it stands.

## Palette colours

`usePaletteColor(token)` reads a palette token of the app's theme, such as `--color-accent`, as a
string, for a native prop no class reaches: a header's title colour, the tab bar's tint, a
`ScrollView`'s `backgroundColor`. It follows light and dark, and answers `undefined` for a token the
theme does not set, or one that is no colour: a missing token paints nothing, never a guess.

```tsx
const tint = usePaletteColor("--color-accent");

<Stack.Screen options={{ headerTintColor: tint }} />;
```

`usePaletteColors(tokens)` reads several at once, in their order, for a drawing such as an SVG.
Declare `tokens` once, outside the component: Uniwind hands back stale values for one render when
the list changes.

```tsx
const ICON_TOKENS = ["--color-icon-bg", "--color-icon-mark"] as const;

const [background, mark] = usePaletteColors(ICON_TOKENS);
```

## Acknowledgements

The screens that credit each open-source work inside the app: the list, one work's licence text,
and an optional short list of the few works the app is built on in front of it. The app keeps its
`licences.json`, which `bascripts licences` writes, its routes and its words; the Package parses
the list and draws the screens on `SettingsSheet`, `SettingsSection` and `SettingsRow`. Each screen's
[content also comes without the sheet](#the-contents-without-the-sheet), for a frame of the app's own.

`createAcknowledgements` takes a `load` that returns the file unparsed, once, as the first screen
opens. A long list loads with a dynamic `import()`, so its text stays out of the app's start:

```ts
// src/modules/settings/acknowledgements.ts
import { createAcknowledgements } from "@byarcadia-app/ui";

import { captureException } from "@/infra/error-reporting";

export const acknowledgements = createAcknowledgements({
  load: async () => (await import("../../../assets/acknowledgements/licences.json")).default,
  featured: [
    { name: "suncalc" },
    { name: "heroui-native", label: "HeroUI Native" },
    { name: "expo", label: "Expo" },
  ],
  onError: captureException,
});
```

| option     | default  | what it does                                                                                     |
| ---------- | -------- | ------------------------------------------------------------------------------------------------ |
| `load`     | required | returns `licences.json` unparsed; called once, as the first screen opens                         |
| `featured` | `[]`     | the works `FeaturedAcknowledgementsScreen` puts on top, in order; each `label` names it anywhere |
| `onError`  | none     | told once of a load that rejects or a list the schema refuses, as `"load"`                       |

Each screen takes the list, its `closeLabel`, `onClose` and `backLabel` as `SettingsSheet` takes
them, and `labels`: the app's `credit(holder, licence)`, such as "© Meta Platforms, Inc. · MIT",
and `versions(versions)`, such as "Versions 0.81.0, 0.83.2", in the app's plural. A row's tap calls
the app's `onOpenLicence` with the `entry` param the licence route reads back, so the routes stay
the app's:

```tsx
// src/modules/settings/acknowledgements-labels.ts
export function useAcknowledgementsLabels(): AcknowledgementsLabels {
  const { t } = useTranslation();
  return {
    credit: (holder, licence) => t("acknowledgements.credit", { holder, licence }),
    versions: (versions) =>
      t("acknowledgements.versions", { count: versions.length, versions: versions.join(", ") }),
  };
}

// src/app/settings/acknowledgements/index.tsx
export default function Acknowledgements() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <AcknowledgementsScreen
      acknowledgements={acknowledgements}
      title={t("acknowledgements.title")}
      note={t("acknowledgements.note")}
      labels={useAcknowledgementsLabels()}
      backLabel={t("settings.backTo", { screen: t("about.title") })}
      closeLabel={t("settings.close")}
      onClose={() => router.dismissTo("/")}
      onOpenLicence={(entry) =>
        router.navigate({ pathname: "/settings/acknowledgements/[entry]", params: { entry } })
      }
    />
  );
}

// src/app/settings/acknowledgements/[entry].tsx
export default function Licence() {
  const { t } = useTranslation();
  const router = useRouter();
  const { entry } = useLocalSearchParams<{ entry: string }>();

  return (
    <LicenceScreen
      acknowledgements={acknowledgements}
      entry={entry}
      labels={useAcknowledgementsLabels()}
      standardNote={(name, licence) => t("acknowledgements.standard", { name, licence })}
      notFound={<Redirect href="/settings/acknowledgements" />}
      backLabel={t("settings.back")}
      closeLabel={t("settings.close")}
      onClose={() => router.dismissTo("/")}
    />
  );
}
```

| screen                           | what it draws                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `AcknowledgementsScreen`         | every work, its credit under its name, as one card in a list that is the sheet's scroll view; `note` under the list |
| `LicenceScreen`                  | one work's name, credit and versions, `standardNote` over a standard text, then the text in paragraphs              |
| `FeaturedAcknowledgementsScreen` | the `featured` works, then a row labelled `allLabel(count)` that calls `onOpenAll`, with `allNote` under it         |

- An app with a short list renders `FeaturedAcknowledgementsScreen` at its index route, and its
  `onOpenAll` navigates to a route of its own, such as `all`, that renders
  `AcknowledgementsScreen`.
- A row names a work by its `featured` label, or else its `name`. A name the list holds more than
  once, one entry per licence text, shows its versions on each row, and a featured one opens the
  entry of its newest version.
- The licence text wraps to the screen: the line breaks of a text hard-wrapped at 80 columns become
  spaces, a blank line parts two paragraphs, and a copyright notice or a list item keeps its own
  line. Each paragraph is its own selectable text, so a long press offers iOS's Copy for it.
- `LicenceScreen` parses `entry` itself. Once the list holds no work there, such as for a link to
  a row an older build had, it renders `notFound` in place of the screen, or an empty sheet
  without it.
- A list that fails to load or to parse goes to `onError` once, as `"load"`, whichever screens read
  it, and the screens stay empty: a list in the bundle fails the same way again, so there is no retry. Without
  `onError` the error is rethrown on a later task.
- `acknowledgementsSchema` is the schema of `licences.json`, and `Acknowledgements` its type, for a
  test of the app's own file. It refuses a work whose `text` points past `texts`.

Each screen takes `classNames`, one per part, [merged over ui's own](#classnames), so an app keeps
a look of its own, such as a serif title and 22 pt cards:

| key           | screen      | part                                                          |
| ------------- | ----------- | ------------------------------------------------------------- |
| `title`       | all three   | the large title, not the band's small one                     |
| `card`        | the lists   | a card of rows                                                |
| `cardTop`     | full list   | over `card` on the first row, such as the radius of the top   |
| `cardBottom`  | full list   | over `card` on the last row, such as the radius of the bottom |
| `separator`   | the lists   | the hairline between two rows                                 |
| `row`         | the lists   | a row itself; an `active:` class holds while it is pressed    |
| `rowName`     | the lists   | a row's title                                                 |
| `rowCredit`   | the lists   | the line under a row's title: the credit and the versions     |
| `credit`      | the licence | the lines under the title: the credit and the versions        |
| `licenceCard` | the licence | the card the licence text sits in                             |
| `licenceText` | the licence | each paragraph of the licence text                            |

The full list draws its one card a slice per row, so `card` goes on every slice: a border of the
sides goes there, and what rounds or borders an end goes on `cardTop` or `cardBottom`.
`FeaturedAcknowledgementsScreen` draws two whole cards, so its `card` takes the radius.

```tsx
<AcknowledgementsScreen
  classNames={{
    title: "font-serif",
    card: "border-x-[0.5px] border-separator",
    cardTop: "rounded-t-[22px] border-t-[0.5px]",
    cardBottom: "rounded-b-[22px] border-b-[0.5px]",
  }}
  {...props}
/>
```

Each list also takes `chevron`, a node that ends every row in place of HeroUI's chevron. With a
`row` class it gives the rows the app's own look and press, such as a heavier SF Symbol and a dim:

```tsx
<AcknowledgementsScreen
  chevron={<IconSymbol name="chevron.right" size={14} weight="semibold" color="muted" />}
  classNames={{ row: "active:opacity-60" }}
  {...props}
/>
```

### The contents without the sheet

An app with navigation of its own, such as a tab that pushes these screens under the native header,
draws a screen's content in its own frame. Each content is its screen without the sheet: no ×, no
chevron, no band, no `bg-overlay` and no title. It needs no `UiProvider`.

| content                           | the screen it is taken from      | the app's title                                    |
| --------------------------------- | -------------------------------- | -------------------------------------------------- |
| `AcknowledgementsContent`         | `AcknowledgementsScreen`         | `header`, a node over the list, 14 pt above it     |
| `FeaturedAcknowledgementsContent` | `FeaturedAcknowledgementsScreen` | `header`, a node over the cards, 22 pt above them  |
| `LicenceContent`                  | `LicenceScreen`                  | `renderHeader(name)`, 4 pt above the work's credit |

A content takes what its screen takes, but for `title`, `closeLabel`, `onClose`, `backLabel` and
`classNames.title`: the app styles the title it draws. `renderHeader` gets the name a person knows
the work by, which the frame's title often needs.

Each content is its own scroll view, a Reanimated `Animated.FlatList` for the list and an
`Animated.ScrollView` for the other two, and takes these props of it:

| prop                             | what it does                                                                |
| -------------------------------- | --------------------------------------------------------------------------- |
| `onScroll`                       | a plain handler, or a Reanimated one, such as one that brings the bar title |
| `scrollEventThrottle`            | how often a plain handler is told                                           |
| `contentInsetAdjustmentBehavior` | `"automatic"` under a native header or a tab bar                            |
| `contentContainerClassName`      | the frame's gutter, top gap and bottom inset; a content has none of its own |
| `contentContainerStyle`          | such as the height a floating header covers                                 |
| `showsVerticalScrollIndicator`   | `false` hides the indicator                                                 |
| `testID`                         | the automation id of the scroll view                                        |

```tsx
// src/modules/settings/licence-screen.tsx, a push under the native header
export function Licence() {
  const { t } = useTranslation();
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const headerHeight = useHeaderHeight();
  const [hasArrived, setHasArrived] = useState(false);

  return (
    <LicenceContent
      acknowledgements={acknowledgements}
      entry={entry}
      labels={useAcknowledgementsLabels()}
      standardNote={(name, licence) => t("acknowledgements.standard", { name, licence })}
      notFound={<Redirect href="/settings/acknowledgements" />}
      renderHeader={(name) => (
        <>
          <Stack.Screen options={{ headerTitle: hasArrived ? name : "" }} />
          <SettingsTitle title={name} />
        </>
      )}
      onScroll={(event) => {
        setHasArrived(event.nativeEvent.contentOffset.y + headerHeight >= 56);
      }}
      scrollEventThrottle={16}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-4 pt-2 pb-8"
    />
  );
}
```

## CrashScreen

`CrashScreen` stands in place of the app when nothing else can render, such as the root error
boundary or a failed migration. It reads no provider, since none may stand above it: React Native
primitives and the native `SafeAreaView` of `react-native-safe-area-context`, coloured through the
theme's tokens. Its content stays clear of the safe area, centred beside a side inset such as
iPhone Duo's rail, and scrolls at accessibility text sizes.

```tsx
// src/app/_layout.tsx
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <CrashScreen
      title={i18n.t("crash.title")}
      message={i18n.t("crash.message")}
      retry={{ label: i18n.t("crash.retry"), onPress: () => void retry() }}
    />
  );
}
```

`retry` is optional: a failed migration's screen takes none, since a second migration in the same
session fails the same way.

## Haptics

`createHaptics(config)` turns the app's [expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
and its haptics switch into seven calls: three impacts, three notifications and the selection tick.
Each plays only while the switch is on. The app passes the result to `UiProvider`, and plays the
same haptics from its own taps.

The app's haptics switch is an entry of the one storage registry the app keeps in
`src/infra/storage/index.ts`, on by default. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  hapticsEnabled: { key: "@my-app/haptics-enabled", schema: z.boolean(), default: true },
});
```

```ts
// src/infra/haptics/index.ts
import { createHaptics } from "@byarcadia-app/ui";
import * as Haptics from "expo-haptics";

import { captureException } from "@/infra/error-reporting";
import { getStored } from "@/infra/storage";

export const haptics = createHaptics({
  haptics: Haptics,
  isEnabled: () => getStored("hapticsEnabled"),
  onError: captureException,
});
```

A component plays one from the tap it answers:

```tsx
const save = () => {
  haptics.success();
  savePost();
};
```

The settings switch reads and writes the same entry through the app's own hook. It plays the tick
after the write, so turning haptics on is felt and turning them off is silent:

```tsx
export function HapticsSwitch() {
  const [isEnabled, setEnabled] = useStored("hapticsEnabled");
  const toggle = () => {
    setEnabled(!isEnabled);
    haptics.selection();
  };

  return <Switch value={isEnabled} onValueChange={toggle} />;
}
```

| `createHaptics` field | type                                       |                                                             |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------- |
| `haptics`             | `HapticsModule`                            | the app's module: `import * as Haptics from "expo-haptics"` |
| `isEnabled`           | `() => boolean`                            | reads the haptics switch from the app's storage             |
| `onError`             | `(cause, { operation }) => void`, optional | called with each haptic the SDK rejects                     |

| call          | plays                                                 |
| ------------- | ----------------------------------------------------- |
| `light()`     | `impactAsync(ImpactFeedbackStyle.Light)`              |
| `medium()`    | `impactAsync(ImpactFeedbackStyle.Medium)`             |
| `heavy()`     | `impactAsync(ImpactFeedbackStyle.Heavy)`              |
| `success()`   | `notificationAsync(NotificationFeedbackType.Success)` |
| `warning()`   | `notificationAsync(NotificationFeedbackType.Warning)` |
| `error()`     | `notificationAsync(NotificationFeedbackType.Error)`   |
| `selection()` | `selectionAsync()`                                    |

- The Package keeps no key of its own. The switch's default lives in the app's storage, so the
  settings switch and every haptic read the same value.
- Each call reads `isEnabled()` first and plays nothing while it is `false`. A switch turned off
  silences the next call; nothing subscribes to it.
- A call returns at once, and never waits for the SDK. A rejection reaches `onError`, never the
  person.
- `ImpactFeedbackStyle.Soft`, `ImpactFeedbackStyle.Rigid` and `performAndroidHapticsAsync` have no
  call. The app calls expo-haptics for them, and reads its switch itself.
- expo-haptics rejects with `UnavailabilityError` on a build without its native module, and then
  every call does. Each one reaches `onError(cause, { operation })`, the shape of `error-reporting`'s
  `captureException`: `cause` is what expo-haptics rejected with, and `operation` the call whose
  haptic failed, such as `"ui.haptics.light"` (`HapticsOperation`). `onError: captureException` type-checks
  when the app's `Operation` union lists each call. Without `onError`, the Package drops the
  rejection.
- A throw from the app's own `isEnabled` reaches the caller of the haptic, which then plays nothing.
  A throw from `onError` is rethrown on a later task, where React Native's global handler, and
  Sentry with it, receives it; it is never an unhandled promise rejection.

## Color scheme

`createColorScheme(storage)` keeps the person's colour scheme, light, dark or the system's, in the
app's storage on [Uniwind](https://uniwind.dev). It paints the stored choice before the first
frame, and gives a hook that reads both the scheme painted and the choice behind it. The app keeps
the choice wherever it keeps its settings, here in
[`@byarcadia-app/storage`](https://github.com/byarcadia-app/foundation/tree/main/packages/storage#readme),
and passes `createColorScheme` a read and a write. The choice is another entry of the same
registry:

```ts
// src/infra/storage/index.ts
import { COLOR_SCHEMES } from "@byarcadia-app/ui";

export const { getStored, setStored, useStored } = createStorage(mmkv, {
  colorScheme: { key: "@my-app/color-scheme", schema: z.enum(COLOR_SCHEMES), default: "system" },
});
```

```ts
// src/infra/color-scheme/index.ts
import { createColorScheme } from "@byarcadia-app/ui";

import { getStored, setStored } from "@/infra/storage";

export const { applyStoredColorScheme, useColorScheme } = createColorScheme({
  read: () => getStored("colorScheme"),
  write: (scheme) => setStored("colorScheme", scheme),
});
```

The root layout paints the stored choice at module scope, before anything renders:

```tsx
// src/app/_layout.tsx
import { Stack } from "expo-router";

import { applyStoredColorScheme } from "@/infra/color-scheme";

applyStoredColorScheme();

export default function RootLayout() {
  return <Stack />;
}
```

`ColorScheme` is one of `COLOR_SCHEMES`: `"system"`, `"light"` and `"dark"`, in the order a picker
lists them. `system` is no choice of a scheme: the app follows the system appearance. A storage
entry parses the stored value with `z.enum(COLOR_SCHEMES)` and reads `"system"` by default, which
is also where Uniwind starts. The Package hands `read()` to Uniwind unchecked, and
`Uniwind.setTheme` throws on a theme it does not know, before anything renders: parse the value,
never cast it.

| function                   | what it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `applyStoredColorScheme()` | reads the stored choice and hands it to `Uniwind.setTheme` |
| `useColorScheme()`         | the scheme painted, the choice and the writer, live        |

- Call `applyStoredColorScheme()` once, at module scope in the root layout. It needs no splash gate:
  MMKV reads synchronously, so the first frame is already in the stored scheme. A `read` must answer
  synchronously for the same reason.
- After the app clears its storage, as a "delete all data" does, call `applyStoredColorScheme()`
  again: it paints the default, `system`.

### useColorScheme

`useColorScheme()` reads Uniwind's `useUniwind()`, and renders again when the scheme or the choice
changes:

| field            | type                            |                                                        |
| ---------------- | ------------------------------- | ------------------------------------------------------ |
| `colorScheme`    | `ThemeName`                     | the theme painted; under `system`, the system's scheme |
| `selectedScheme` | `ThemeName \| "system"`         | the choice, `system` included: what a picker ticks     |
| `isDark`         | `boolean`                       | whether the theme painted is `dark`                    |
| `setColorScheme` | `(scheme: ColorScheme) => void` | writes the choice, then hands it to `Uniwind.setTheme` |

- `setColorScheme` is the one writer of the choice, the same function on every render. A direct
  `Uniwind.setTheme` paints a scheme that the next launch forgets.
- Under `system`, `colorScheme` follows the system appearance as the person switches it, and
  `selectedScheme` stays `system`. A chosen scheme holds over a system change.
- Back to `system` from a chosen scheme, `selectedScheme` is `system` at once, while `colorScheme`
  keeps the chosen one until React Native reports the system's scheme in its next appearance event.
- A picker ticks `selectedScheme`, never `colorScheme`: under `system` the two differ.
  React Native's `useColorScheme` gives no choice at all, only a scheme.
- `ThemeName` is Uniwind's, typed from the themes the app registers. With Uniwind's two,
  `colorScheme` is `"light" | "dark"` and `selectedScheme` is a `ColorScheme`.
- Inside Uniwind's `ScopedTheme`, the hook reads the scoped theme as `useUniwind()` does, and
  `selectedScheme` is that theme too. Render a picker outside one.
- Read `isDark` where a class cannot reach: a native prop, a blur tint, the status bar. A
  `dark:` class follows the scheme without it.

## Accessibility

Reduce Motion and Reduce Transparency, live. React Native answers each setting asynchronously, and
Reanimated reads Reduce Motion once, at launch. The two hooks start from the best value at hand and
follow every change after it, and `ReduceMotionBridge` carries a change to Reanimated's animations.
`IconButton`, `CapsuleButton` and `useLiquidGlass` follow Reduce Transparency through
`useReduceTransparency`.

The app renders `ReduceMotionBridge` once, in its root layout, and hands `useReduceMotion()` to HeroUI
Native's provider:

```tsx
// src/app/_layout.tsx
import { ReduceMotionBridge, useReduceMotion } from "@byarcadia-app/ui";
import { Stack } from "expo-router";
import { HeroUINativeProvider } from "heroui-native";

export default function RootLayout() {
  const isReduceMotion = useReduceMotion();

  return (
    <>
      <ReduceMotionBridge />
      <HeroUINativeProvider config={isReduceMotion ? { animation: "disable-all" } : undefined}>
        <Stack />
      </HeroUINativeProvider>
    </>
  );
}
```

HeroUI turns its animations off when Reanimated's launch value asks to reduce motion, or when its
`animation` config is `"disable-all"`. The config carries Reduce Motion turned on after launch. Turned
off after a launch with it on, HeroUI's animations stay off until the next launch.

### useReduceMotion

`useReduceMotion()` returns whether the system asks to reduce motion, and renders again when the
person changes the setting.

- Each mount reads `AccessibilityInfo.isReduceMotionEnabled()` and listens for
  `reduceMotionChanged`. A change heard while the read is in flight wins over its answer.
- A read that rejects keeps the last value and reaches the `onError` of the `UiProvider` above the
  hook as `"reduceMotion"`. Called above `UiProvider`, as in the root layout, or with no `onError`,
  the rejection is dropped, and the hook still follows `reduceMotionChanged`.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts from Reanimated's `useReducedMotion()`, the value at launch.
- Read it for motion the app runs outside Reanimated, and for HeroUI's config, as above. A
  Reanimated animation on the default `ReduceMotion.System` follows
  [`ReduceMotionBridge`](#reducemotionbridge) without it.

### useReduceTransparency

`useReduceTransparency()` returns whether iOS asks to reduce transparency, and renders again when
the person changes the setting. On Android it is always `false`: React Native answers the read with
`false` and never fires the event.

- Each mount reads `AccessibilityInfo.isReduceTransparencyEnabled()` and listens for
  `reduceTransparencyChanged`. A change heard while the read is in flight wins over its answer.
- A read that rejects keeps the last value and reaches the `onError` of the `UiProvider` above the
  hook as `"reduceTransparency"`. Called above `UiProvider`, or with no `onError`, the rejection is
  dropped, and the hook still follows `reduceTransparencyChanged`.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts at `false`: a one-frame flash of the effect costs a person who
  wants it nothing.
- Gate a glass or blur effect on it. `isLiquidGlassAvailable()` from `expo-glass-effect` checks only
  that the components exist, so it may stay `true` while Reduce Transparency is on.

### ReduceMotionBridge

`<ReduceMotionBridge />` renders nothing on screen. `UiProviders` renders it; an app that renders
`UiProvider` alone renders it once, in the root layout.

Reanimated reads Reduce Motion once, at launch, so its animations on the default
`ReduceMotion.System` keep the launch value. While the setting differs from that value, the bridge
mounts Reanimated's `ReducedMotionConfig` with `ReduceMotion.Always` or `ReduceMotion.Never`. When
the setting returns to the launch value, the bridge unmounts it, and Reanimated's own value is the
right one again.

It mounts nothing while the setting holds its launch value: a mounted `ReducedMotionConfig` logs a
warning on every development launch.

## Dynamic Type

Two hooks for a screen that lays out differently at the accessibility text sizes. The Package holds
no text and no layout: each screen decides what to stack.

### useIsAx

`useIsAx()` returns whether Dynamic Type is at one of the AX sizes, a font scale of 1.5 or more. iOS
reports the largest size before them, xxxLarge, as about 1.35. It reads `useWindowDimensions()`, so
it renders again when the person changes the size.

### useStacked

`useStacked(values, isAx)` says whether a group of values, such as the time and the label of a row,
takes its stacked layout. It is `true` at the AX sizes, and when a value does not fit on one line in
the tight layout.

```tsx
import { useIsAx, useStacked } from "@byarcadia-app/ui";
import { useLayoutEffect, useRef } from "react";
import { Text, View } from "react-native";

function SunRow({ title, rise }: { title: string; rise: string }) {
  const isAx = useIsAx();
  const { isStacked, onWrap, onTextLayout } = useStacked([title, rise], isAx);
  const titleRef = useRef<Text>(null);
  const valueRef = useRef<Text>(null);

  // Beside the title, a taller value has wrapped: ask for the stacked layout before the paint.
  useLayoutEffect(() => {
    if (!isStacked && valueRef.current && titleRef.current) {
      if (valueRef.current.offsetHeight > titleRef.current.offsetHeight) {
        onWrap();
      }
    }
  });

  return isStacked ? (
    <View>
      <Text onLayout={onTextLayout}>{title}</Text>
      <Text>{rise}</Text>
    </View>
  ) : (
    <View className="flex-row justify-between">
      <Text ref={titleRef} onLayout={onTextLayout}>
        {title}
      </Text>
      <Text ref={valueRef}>{rise}</Text>
    </View>
  );
}
```

- The hook tries the tight layout first for each new set of values and each new text height, so a
  group that stacked at one size or one language goes back to one line where it fits again.
- `onWrap` records that the values it was last given did not fit. Call it from a layout effect, as
  above, so the stacked layout lands before the paint.
- Pass `onTextLayout` as the `onLayout` of a text whose height follows the text size and not the
  group's layout. It tells the hook that the native layout has a new size, which `fontScale`
  reports sooner than the layout does.

## Springs

`springConfig`, `springStep` and `isAtRest` for motion that follows a gesture. A spring is
`{ response, damping }` as Board `id/Motion` names it: `response` is the period of its undamped swing
in seconds, and `damping` its damping ratio, `1` for no bounce. Each field defaults, to the 0.4 s
spring that ends a gesture: `{}` settles with no bounce, and `{ damping: 0.8 }` bounces slightly, as
after a flick with momentum.

| call                                              | returns                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `springConfig(spring?)`                           | `{ mass, stiffness, damping }`, a unit mass, for Reanimated's `withSpring`    |
| `springStep(state, { target, seconds, spring? })` | the `{ position, velocity }` a spring reaches `seconds` later                 |
| `isAtRest(state, target, { distance, speed })`    | whether the position is within `distance` of `target` and slower than `speed` |

```tsx
import { springConfig } from "@byarcadia-app/ui";
import { withSpring } from "react-native-reanimated";

offset.set(withSpring(0, { ...springConfig({ damping: 0.8 }), velocity }));
```

`springStep` integrates in steps of 1/240 s or shorter, so a long `seconds` stays stable. A fling
that a hook moves frame by frame, outside Reanimated's own animation, calls it with the frame's
duration until `isAtRest` is `true`. All three are worklets: call them from the UI thread as well as
from React.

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

## Testing

The Package ships no `./testing` entry: the app's modules reach it only through `UiProvider`, so a
test passes fakes of them there. A fake `expo-glass-effect` answers both gates and renders
`GlassView` as a plain view; a fake `expo-symbols` renders `SymbolView` as one, and a fake
`expo-blur` its `BlurView`, for a screen with a `ScrollHeader`. A fake
`expo-haptics` holds `ImpactFeedbackStyle` with `Light`, `Medium` and `Heavy`, and
`NotificationFeedbackType` with `Success`, `Warning` and `Error`, spelled as the SDK spells them,
and the three calls `impactAsync`, `notificationAsync` and `selectionAsync`. The colour scheme
reaches the Package only through the read and the write the app passes, so a test passes a pair
over a variable in memory. The Package's
peers ship native code or plain JavaScript the app's tests swap whole; a stand-in holds at least
what the Package calls. `react-native-keyboard-controller` and `react-native-safe-area-context`
each ship their own mock, under `jest/`, which the app's tests can take as their stand-in:

| peer                               | the Package calls                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heroui-native`                    | `Button` with `hitSlop`, `Button.Label` with a `className`, `Typography` with `type`, `color`, `weight` and `numberOfLines`, `ListGroup` with `Item`, `ItemPrefix` and `ItemSuffix`, `Separator`, `Switch` with `isSelected` and `onSelectedChange`, `Toast` with `Title` and `Action`, `HeroUINativeProvider` with `config`, `cn` and `useThemeColor`                                                                                                                            |
| `react-native`                     | `Alert.alert`, `Linking.openURL`, `Share.share`, `View`, `Pressable` with `hitSlop`, `Text` with `onLayout` and `selectable`, `ScrollView`, `useWindowDimensions` with `fontScale`, `measureInWindow()` on a `View` and on the scroll host `getNativeScrollRef()` returns, and `AccessibilityInfo`: `isReduceMotionEnabled`, `isReduceTransparencyEnabled` and `addEventListener`                                                                                                 |
| `uniwind`                          | `withUniwind`, in auto mode and with a manual `style` mapping, `Uniwind.setTheme`, `useUniwind`, for `theme` and `hasAdaptiveThemes`, and `useCSSVariable` with one name and with a list                                                                                                                                                                                                                                                                                          |
| `react-native-reanimated`          | `Animated.View`, `Animated.ScrollView`, `Animated.FlatList` with `ListHeaderComponent`, `ListFooterComponent` and `ItemSeparatorComponent`, `useSharedValue`, `useDerivedValue`, `useAnimatedScrollHandler`, `useAnimatedStyle`, `useAnimatedReaction`, `makeMutable`, `withTiming`, `interpolate`, `Extrapolation`, and `get()` and `set()` on a shared value; `ReduceMotion`, `ReducedMotionConfig` and `useReducedMotion`, all in its own mock, `react-native-reanimated/mock` |
| `react-native-worklets`            | `scheduleOnRN`, in its own mock, `react-native-worklets/src/mock`                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `react-native-gesture-handler`     | `GestureHandlerRootView` with `style`, `GestureDetector`, `usePanGesture` with `testID`, `activeOffsetX`, `failOffsetY`, `onBegin`, `onActivate`, `onUpdate` and `onDeactivate`, and `GestureStateManager.fail`, which its own `react-native-gesture-handler/jestSetup` mocks at the native module                                                                                                                                                                                |
| `react-native-keyboard-controller` | `KeyboardProvider`, `KeyboardAwareScrollView` with `getNativeScrollRef()` and `scrollTo()` on its ref, `KeyboardStickyView`, `KeyboardEvents.addListener()` and `remove()` on the subscription it returns, `useReanimatedFocusedInput` and `useReanimatedKeyboardAnimation`, with `get()` on the `input` and `progress` they return                                                                                                                                               |
| `react-native-safe-area-context`   | `useSafeAreaInsets`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

keyboard-controller's mock renders `KeyboardAwareScrollView` as the Jest `ScrollView` of
`@react-native/jest-preset`. That `ScrollView`'s `getNativeScrollRef()` returns `undefined`. The
mock's `KeyboardEvents.addListener()` never calls its listener. A test that renders a screen with a
`keyboardBlock` runs without throwing, but the scaffold neither scrolls the block nor squeezes it. A
test of `keyboardBlock` stubs three calls:

- `getNativeScrollRef()` returns an object whose `measureInWindow()` calls back with the scroll
  host's frame.
- `measureInWindow()` on the block's `View` calls back with the block's frame. The mock's
  `useReanimatedFocusedInput` places the focused input at an `absoluteY` of 100, and the block's
  frame must contain it. The preset shares one `measureInWindow()` mock across every `View`,
  `Text`, `TextInput` and `ScrollView`, so the stub answers for all of them, not only the block.
- `KeyboardEvents.addListener()` keeps each listener by its event name and returns `{ remove }`.
  The test calls the `keyboardWillShow` listener with an event that holds the keyboard's `height`
  and `duration`.

`scrollTo()` is already a mock on the Jest `ScrollView`, so it needs no stub and the test asserts on
it. That `ScrollView` never fires `onScroll`, so each `scrollTo()` starts from an offset of 0.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent, `skills/byarcadia-app-ui/`,
beside `CHANGELOG.md`. It covers when to reach for each component, the setup in an Expo Router app,
the traps behind each rule and the migration between versions, for the version installed. Link it
into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`2776e746`:
`icon-button.tsx`, `icon-symbol.tsx`, `button.tsx` and `back-header.tsx` under
`src/shared-components/ui/`, `src/shared-components/screen-layout/` without its glow and its
design-board badge, and `src/utils/navigation.ts`, with the rules in its
`docs/agents/liquid-glass.md`, `docs/agents/ui.md` and `docs/agents/screen-layout.md`. The haptics,
the colour scheme and the accessibility hooks come from
`7093192f`:
`src/utils/haptics.ts`, `src/utils/color-scheme.ts`, `src/shared-hooks/use-color-scheme.ts`,
`src/shared-hooks/use-reduce-motion.ts`, `src/shared-hooks/use-reduce-transparency.ts` and the
Reduce Motion bridge in `src/shared-components/providers/app-provider/app-provider.tsx`. The guarded
write, the alerts and the first-run gate come from the same commit as the first:
`src/shared-hooks/use-guarded-write.ts`, `src/utils/alerts.ts`, `src/app/index.tsx`,
`src/app/+native-intent.tsx` and `src/modules/onboarding/utils/system-path.ts`. Grateful Me keeps its
own copy. `CapsuleButton` is new to Foundation, built on the rules of Grateful Me's
`icon-button.tsx`. `ScrollHeader` comes from Grateful Me's
`src/modules/posts/components/post-scroll-header.tsx` at
`a97c2ec6`.
In the Package the band reaches full opacity over 24 pt, the title takes a tap from half its way in,
and the offset comes from `ScreenLayout`. New to Foundation, for Daylight Arc's page sheets and its
press: the `sheet` shape, a floating header over `scrolls="child"` with `useScreenScroll`,
`scrollRef`, `pressFeedback`, and `ScrollHeader`'s `titleAccessibilityLabel` and
`onTitleArrivedChange`.

The settings rows and sheet, the help links and `CrashScreen` come from Daylight Arc at `c8cac39b`:
`src/shared/components/settings-section.tsx`, `settings-sheet.tsx` and `sheet-band.tsx`,
`src/modules/settings/help-rows.ts`, `links.ts`, `open-outside.ts` and `app-version.ts`, and
`src/infra/error-reporting/crash-screen.tsx` with `src/db/database-error.tsx`. `SwitchRow` is the
row `src/modules/settings/usage-row.tsx` draws, and takes the icon of Grateful Me's switch rows.
In the Package each row, the sheet and the crash screen take their words through props, the sheet
its close action through `onClose` and the help links their addresses as parameters.

The Acknowledgements screens come from Daylight Arc at `95db3ec`:
`src/modules/settings/acknowledgements.ts`, `acknowledgements-screen.tsx`, `all-licences-screen.tsx`,
`licence-screen.tsx`, `featured.ts` and `licence-text.ts`, with the paragraph rule of Cardpost's
`src/modules/settings/licence-text.ts` at `60e5396`, which keeps a list item on its own line. In the
Package the app passes its loader, its featured works, its words and its navigation, and the
TanStack Query cache Daylight Arc loads the list through becomes a store of the Package's own.

`UndoToast` and `UNDO_MS`, `usePaletteColor`, `UiProviders`, `HelpSection`, `AppFooter` and the
switch of `UsageSwitch` come from Cardpost: `src/shared/components/undo-toast.tsx`,
`src/shared/hooks/use-palette-color.ts`, `src/providers/ui-providers.tsx` and, under
`src/modules/settings/`, `help-section.tsx`, `app-footer.tsx` and `usage-section.tsx`. Daylight Arc
holds the same provider, sections and row, and the list form of `usePaletteColors` comes from its
`src/modules/today/arc-colors.ts`. In the Package each takes the app's words, addresses, version
source, analytics calls and stored value through props, `UndoToast` its placement from
`UiProviders`, and each failure goes to `onError` under a `UiOperation` tag.

`SwipePager` comes from Daylight Arc at `44d2912`: `src/modules/onboarding/pager.tsx` and
`pager-rules.ts`. Cardpost's `pager.tsx` takes the same Reduce Motion numbers. In the Package the
pages come as children, and `claims` stands in for the sun's `ownerOfGesture`.

`useIsAx`, `useStacked` and the spring helpers come from Daylight Arc at `c8cac39b`:
`src/shared/hooks/use-is-ax.ts` and `use-stacked.ts`, and `src/shared/utils/spring.ts`. The spring's
0.4 s presets are the defaults of its two fields.

## License

MIT
