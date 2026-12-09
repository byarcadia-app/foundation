---
name: byarcadia-app-ui
description: Set up, use and upgrade @byarcadia-app/ui, the layer a byArcadia iOS Expo Router app builds on HeroUI Native. UiProvider hands the app's haptics, expo-glass-effect, expo-symbols, an optional expo-blur, router, alert labels and onError to every component; ScreenLayout is a screen's frame, with its safe-area insets per shape, the keyboard, a footer that rides it, a header, a FAB and a background; ScrollHeader is a floating header's blur band, which fades in as content scrolls under it, with a title that arrives with it; IconButton is an icon-only button and CapsuleButton a text capsule on iOS 26 Liquid Glass, each with a HeroUI fallback; GlassChromeDisc and useLiquidGlass serve chrome of the app's own; IconSymbol tints an SF Symbol from the theme; Button is HeroUI's with a haptic on each press; BackHeader is a screen's back row; goBackOrHome goes back or home; useAlerts opens the native notice and destructive confirm; useGuardedWrite allows one write in flight and reports a failure; FirstRunGate and createRedirectSystemPath gate a launch and its deep links on a first-run flag. createHaptics plays haptics behind the app's switch, createColorScheme keeps the light, dark or system colour scheme, and useReduceMotion, useReduceTransparency and ReduceMotionBridge follow the accessibility settings live. Use when the app adds a screen, a footer CTA, a safe-area inset, a header that blurs or shows a title as content scrolls under it, a close, back or floating action button, a glass chip such as "Now", a back header or a call to action, renders an SF Symbol, reaches for GlassView or SymbolView, shows an Alert, guards a write against a double tap, adds onboarding or a first-run gate, handles a deep link, plays a haptic, adds a haptics switch or a colour scheme picker, gates motion, glass or blur on Reduce Motion or Reduce Transparency, imports HeroUI's Button, sets up the Package's stylesheet or provider, or bumps @byarcadia-app/ui to a version with breaking changes.
---

# @byarcadia-app/ui

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/ui`. Its README sections below are copied from that version's README.

## When to reach for it

- A screen: `ScreenLayout` with the `padding` of its shape. Never a `SafeAreaView`,
  `useSafeAreaInsets` or a `*-safe-*` class in a screen, and never a CTA as the last child of the
  content: it goes in `footer`.
- A page sheet: `ScreenLayout` with `padding="sheet"`, never another shape borrowed for its missing
  top inset, and never a negative margin against the window's inset.
- A control clear of a side inset, such as iPhone Duo's trailing status bar: nothing of the app's
  own. Every `ScreenLayout` slot takes the side insets, a sheet its own overlap with them, and the
  app's gutter adds to them. Never `useSafeAreaInsets().right`, `px-safe` or a wider gutter to clear
  them.
- A header over content that scrolls under it: `ScrollHeader` as the `header` of a `ScreenLayout`
  with `headerMode="floating"`. Never a `BlurView` from `expo-blur` built by hand, and never a
  blur whose `intensity` animates. Over a list that is its own scroll view, `scrolls="child"` and
  `useScreenScroll()` in the list, never a `scrollOffset` fed by hand.
- A screen that opens scrolled to a point: `scrollRef` and `onContentSizeChange` on its
  `ScreenLayout`, never a `ScrollView` of its own inside a `scrolls="child"` layout for the ref.
- The press of every button: `pressFeedback` on `UiProvider` once, never an `animation` prop
  repeated at each call site.
- A close, back or floating action button: `IconButton`. Never `GlassView` from
  `expo-glass-effect` in a screen, and never an icon-only HeroUI `Button` built by hand. A `plain`
  one stands on the background or on a `ScrollHeader`'s band, never over content with no band.
- A word in the chrome, such as "Now": `CapsuleButton`. Never a HeroUI `Button` in a capsule built
  by hand where the chrome is glass.
- Chrome of the app's own that must own its outer node, such as a menu trigger: `GlassChromeDisc`
  inside it, or a branch on `useLiquidGlass()`.
- An SF Symbol anywhere: `IconSymbol`, with a HeroUI theme colour. Never `SymbolView` with a raw
  colour.
- A button with a label: `Button` and `Button.Label` from `@byarcadia-app/ui`, never from
  `heroui-native`, and never a haptic wired at the call site.
- The row above a standalone screen: `BackHeader`. Never a back button that calls `router.back()`
  alone: on a screen a deep link opened, nothing is under it.
- An element an automation tool or an agent drives: `testID` on each interactive component, valued
  `<surface>.<element>` as Test ids shows, never a scenario that finds it by its translated label.
- Going back from a screen a deep link may open alone: `goBackOrHome` or `useGoBackOrHome`, never
  `router.back()` alone.
- A native notice or a destructive confirm: `useAlerts`, never `Alert.alert` called by hand: the
  button labels are the app's, held once in `UiProvider`.
- A write behind a tap that can fail: `useGuardedWrite`, never a `try`/`catch` of its own: it
  allows one write in flight, reports to the app's `onError` and shows the notice.
- A first-run flow such as onboarding: `FirstRunGate` as the index route and
  `createRedirectSystemPath` as `redirectSystemPath` in `+native-intent.tsx`, never a conditional
  wrapper in the root layout, and never a link left to route past the gate.
- A haptic on a tap: `createHaptics` once, in the app's `src/infra/haptics/index.ts`, its calls from each
  tap, never `expo-haptics` called directly: every haptic follows the app's switch.
- The colour scheme: `createColorScheme` once, `useColorScheme` wherever a screen reads the scheme
  or a picker ticks the choice, never `Uniwind.setTheme` called directly: a direct call paints a
  scheme that the next launch forgets.
- Reduce Motion or Reduce Transparency: `useReduceMotion` and `useReduceTransparency`, never
  `AccessibilityInfo` or Reanimated's `useReducedMotion` read by hand: the second is the value at
  launch alone.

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
     `react-native-worklets`, `expo-glass-effect`, `expo-haptics`, `expo-symbols`, `expo-blur` and
     `react-native-keyboard-controller`;
   - each use of `GlassView`, `SymbolView`, `BlurView`, `expo-haptics`, `Uniwind.setTheme`,
     `AccessibilityInfo` and an icon-only HeroUI `Button`;
   - each screen's root, its safe-area insets and its keyboard handling.
2. Install with pnpm, and the three Expo SDK modules and keyboard-controller with
   `pnpm expo install`, as Setup shows, and `expo-blur` too where a screen takes a `ScrollHeader`.
   Then prebuild and rebuild the development build.
3. Import `@byarcadia-app/ui/styles` in the CSS entry, after `heroui-native/styles`.
4. Create the app's `haptics` once, with `createHaptics`, as Haptics shows.
5. Render `UiProvider` once, inside `HeroUINativeProvider`, with the app's `haptics`, its two modules
   imported whole, `expo-blur` imported whole as `blur` where a screen takes a `ScrollHeader`,
   expo-router's `router`, the translated `labels` of the alert buttons, if the app reports
   errors its `onError`, and, if its design sets one press, `pressFeedback`. `HeroUINativeProvider` renders inside
   keyboard-controller's `KeyboardProvider`.
6. Replace each glass button with `IconButton`, each `SymbolView` with `IconSymbol`, each HeroUI
   `Button` with the Package's, and each hand-built back row with `BackHeader`, which takes the
   translated label of its button. Give each screen a `ScreenLayout` with the `padding` of its
   shape, and move its CTA into `footer`. Replace each hand-built blur band over a floating header
   with `ScrollHeader`, and drop the `scrollOffset` that fed it.
7. Create the app's colour scheme with `createColorScheme`, call `applyStoredColorScheme()` in the
   root layout, and render `ReduceMotionBridge` there, as Color scheme and Accessibility show.
8. Replace each `Alert.alert` with `useAlerts`, each hand-rolled in-flight flag around a write with
   `useGuardedWrite`, and each `router.back()` with `goBackOrHome`. For a first-run flow, make the
   index route a `FirstRunGate` and export `createRedirectSystemPath` from `+native-intent.tsx`.
9. Run the app's type check, then the app on an iOS 26 device. Turn Reduce Transparency on in iOS
   Settings → Accessibility → Display & Text Size while it runs: each glass button turns into
   HeroUI's.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/ui
pnpm expo install expo-glass-effect expo-haptics expo-symbols react-native-keyboard-controller
```

An app with a [`ScrollHeader`](#scrollheader) also installs `expo-blur`:

```bash
pnpm expo install expo-blur
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency                    | version |
| ---------------------------------- | ------- |
| `heroui-native`                    | ^1.0.0  |
| `react`                            | ^19.0.0 |
| `react-native`                     | >= 0.88 |
| `react-native-keyboard-controller` | ^1.21.0 |
| `react-native-reanimated`          | ^4.0.0  |
| `react-native-safe-area-context`   | ^5.0.0  |
| `react-native-worklets`            | >=0.5.0 |
| `uniwind`                          | ^1.0.0  |

Reanimated 4 lists `react-native-worklets` as its own peer, so an app on Reanimated 4 already
installs it.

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

The app builds its `Haptics` with `createHaptics` ([Haptics](#haptics)), and renders `UiProvider`
once, inside `HeroUINativeProvider`, which renders inside keyboard-controller's `KeyboardProvider`:

```tsx
// src/app/_layout.tsx
import { UiProvider } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router, Stack } from "expo-router";
import * as Symbols from "expo-symbols";
import { HeroUINativeProvider } from "heroui-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Easing } from "react-native-reanimated";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";
import i18n from "@/localization";

const PRESS = { scale: 0.97, duration: 160, easing: Easing.bezier(0.23, 1, 0.32, 1) };

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <HeroUINativeProvider>
        <UiProvider
          haptics={haptics}
          glassEffect={GlassEffect}
          symbols={Symbols}
          blur={Blur}
          router={router}
          labels={{
            done: i18n.t("common.done"),
            cancel: i18n.t("common.cancel"),
            confirm: i18n.t("common.confirm"),
          }}
          onError={captureException}
          pressFeedback={PRESS}>
          <Stack />
        </UiProvider>
      </HeroUINativeProvider>
    </KeyboardProvider>
  );
}
```

The safe-area insets come from HeroUI: `HeroUINativeProvider` renders a `SafeAreaListener` that
feeds them to Uniwind, inside the `SafeAreaProvider` expo-router mounts. The app adds no inset
wiring of its own, and never mounts a `SafeAreaProvider`.

`labels` is the app's words for the three alert buttons: the Package ships no language. `onError` is
optional and takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, so
the app passes one straight to the other; `useGuardedWrite` is what calls it. `blur` is optional:
only [`ScrollHeader`](#scrollheader) reads it, and an app without one installs no `expo-blur`.

`UiProvider` reads both of expo-glass-effect's gates once, as it mounts: neither changes while the
app runs.

`pressFeedback` is optional and sets the press of every HeroUI pressable once, for the whole app.
HeroUI's own config can only turn every animation off, and it reads the press per component, from
each one's `animation` prop. `UiProvider` takes the app's value, and the Package hands it to
[`Button`](#button), to the fallback and `plain` variant of [`IconButton`](#iconbutton), to
`CapsuleButton`'s fallback and to a [`ScrollHeader`](#scrollheader) title that takes a tap.

| field      | what it does                                                        |
| ---------- | ------------------------------------------------------------------- |
| `scale`    | the scale while pressed, such as `0.97`                             |
| `duration` | the milliseconds to that scale and back                             |
| `easing`   | a Reanimated easing; HeroUI's `Easing.out(Easing.ease)` when absent |

- The press has the same depth at every width. HeroUI deepens a narrow press by `300 / width`, so
  0.97 would reach 0.80 on a 44 pt button; with `pressFeedback` the Package turns that off.
- Under Reduce Motion the scale jumps without animating, as HeroUI's does: Reanimated's
  `ReduceMotion.System`, which [`ReduceMotionBridge`](#reducemotionbridge) keeps live.
- Liquid Glass keeps its own native press: `IconButton` and `CapsuleButton` on glass take none.
- Without `pressFeedback`, each pressable presses as HeroUI does by default: 0.985 over 300 ms,
  deepened by width.
- `UiProvider` reads the three fields, not the object, so an object written inline re-renders no
  pressable.

<!-- /README.md#setup -->

<!-- README.md#iconbutton -->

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
- `plain` is legible only on the background or on a [`ScrollHeader`](#scrollheader)'s band, which
  backs the glyph once content scrolls under it. It never stands over an image, or over scrolling
  content with no band behind it.
- `ghost` is the fallback's one transparent variant: HeroUI's `button.css` is unlayered, so a
  `bg-transparent` class would lose to `tertiary` in silence.
- The glass and HeroUI's `Button` each give their own press feedback; the glass skips HeroUI's
  scale animation. The fallback and `plain` press at the app's [`pressFeedback`](#setup).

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

<!-- /README.md#iconbutton -->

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

<!-- README.md#backheader -->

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

<!-- /README.md#backheader -->

<!-- README.md#test-ids -->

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

<!-- /README.md#test-ids -->

<!-- README.md#gobackorhome -->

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

<!-- /README.md#gobackorhome -->

<!-- README.md#alerts -->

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

<!-- /README.md#alerts -->

<!-- README.md#useguardedwrite -->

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

<!-- /README.md#useguardedwrite -->

<!-- README.md#first-run -->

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

<!-- /README.md#first-run -->

<!-- README.md#screenlayout -->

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
  [`pressFeedback`](#setup).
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
  render that passes it ([Errors](#errors)).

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

<!-- /README.md#screenlayout -->

<!-- README.md#haptics -->

## Haptics

`createHaptics(config)` turns the app's [expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
and its haptics switch into seven calls: three impacts, three notifications and the selection tick.
Each plays only while the switch is on. The app passes the result to `UiProvider`, and plays the
same haptics from its own taps.

The app's haptics switch is an entry of its own storage, on by default. With
`@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, useStored } = createStorage(mmkv, {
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
  haptic failed, such as `"light"` (`HapticsOperation`). `onError: captureException` type-checks
  when the app's `Operation` union lists each call. Without `onError`, the Package drops the
  rejection.
- A throw from the app's own `isEnabled` reaches the caller of the haptic, which then plays nothing.
  A throw from `onError` is rethrown on a later task, where React Native's global handler, and
  Sentry with it, receives it; it is never an unhandled promise rejection.

<!-- /README.md#haptics -->

<!-- README.md#color-scheme -->

## Color scheme

`createColorScheme(storage)` keeps the person's colour scheme, light, dark or the system's, in the
app's storage on [Uniwind](https://uniwind.dev). It paints the stored choice before the first
frame, and gives a hook that reads both the scheme painted and the choice behind it. The app keeps
the choice wherever it keeps its settings, here in
[`@byarcadia-app/storage`](https://github.com/byarcadia-app/foundation/tree/main/packages/storage#readme),
and passes `createColorScheme` a read and a write:

```ts
// src/infra/color-scheme/index.ts
import { createStorage } from "@byarcadia-app/storage";
import { COLOR_SCHEMES, createColorScheme } from "@byarcadia-app/ui";
import { z } from "zod";

import { mmkv } from "@/infra/storage";

const { getStored, setStored } = createStorage(mmkv, {
  colorScheme: { key: "@my-app/color-scheme", schema: z.enum(COLOR_SCHEMES), default: "system" },
});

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

<!-- /README.md#color-scheme -->

<!-- README.md#accessibility -->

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

`<ReduceMotionBridge />` renders nothing on screen. Render it once, in the root layout.

Reanimated reads Reduce Motion once, at launch, so its animations on the default
`ReduceMotion.System` keep the launch value. While the setting differs from that value, the bridge
mounts Reanimated's `ReducedMotionConfig` with `ReduceMotion.Always` or `ReduceMotion.Never`. When
the setting returns to the launch value, the bridge unmounts it, and Reanimated's own value is the
right one again.

It mounts nothing while the setting holds its launch value: a mounted `ReducedMotionConfig` logs a
warning on every development launch.

<!-- /README.md#accessibility -->

<!-- README.md#errors -->

## Errors

The Package reports a failure to the app's `onError` and shows the person a notice for one thing
alone: a write that `useGuardedWrite` guards throws. A haptic the SDK rejects goes to the `onError`
of `createHaptics`, and a rejected read of a system setting to `UiProvider`'s `onError`; without an
`onError`, or above `UiProvider`, that rejection is dropped. A throw from `ScrollHeader`'s
`onTitleArrivedChange` goes to `UiProvider`'s `onError` as `"titleArrivedChange"`, once the title
has arrived; without an `onError` it is rethrown on a later task. A throw from any `onError` is
rethrown on a later task, never lost and never an unhandled rejection. React Native's global handler
treats a rethrow as fatal, and in a release build it ends the app once Sentry has sent the event, so
pass `onError` in production. An app whose `Operation` union types `onError` lists
`"reduceMotion"`, `"reduceTransparency"` and `"titleArrivedChange"` beside the operations of its
guarded writes. `ScreenLayout`, `useKeyboardSqueeze`, `useScreenScroll` and the functions
`showNotice`, `showDestructiveConfirm`, `goBackOrHome` and `createRedirectSystemPath` read nothing
from `UiProvider`. Any other component or hook used outside it throws on its first render:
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
