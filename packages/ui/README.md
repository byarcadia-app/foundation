# @byarcadia-app/ui

The layer byArcadia's iOS apps build on [HeroUI Native](https://heroui.com/docs/native): a screen
scaffold that owns the safe-area insets, the keyboard and a footer that rides it, an icon-only
button on iOS 26 Liquid Glass with a HeroUI fallback, an SF Symbol tinted from the theme, HeroUI's
button with a haptic on each press, and a back header. `UiProvider` takes the app's haptics, its
`expo-glass-effect` and `expo-symbols` modules, its expo-router `router` and the labels a component
shows, and each component reads them from it. The Package colours only through the theme's tokens,
runs on iOS alone, and re-exports
[`accessibility`](https://github.com/byarcadia-app/foundation/tree/main/packages/accessibility#readme),
[`haptics`](https://github.com/byarcadia-app/foundation/tree/main/packages/haptics#readme) and
[`color-scheme`](https://github.com/byarcadia-app/foundation/tree/main/packages/color-scheme#readme),
so an app installs and imports one Package for its UI.

The code comes from Grateful Me at
[`2776e746`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/2776e746bd34ed388565d9935d05118a8c7c58d5):
`icon-button.tsx`, `icon-symbol.tsx`, `button.tsx` and `back-header.tsx` under
`src/shared-components/ui/`, `src/shared-components/screen-layout/` without its glow and its
design-board badge, and `src/utils/navigation.ts`, with the rules in its
`docs/agents/liquid-glass.md`, `docs/agents/ui.md` and `docs/agents/screen-layout.md`. Grateful Me
keeps its own copy.

## Setup

The app installs HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, then the Package,
`react-native-keyboard-controller` and the two Expo SDK modules it hands over. The Package never
imports `expo-glass-effect` or `expo-symbols`: each SDK's peer is all of `expo`, so their versions
follow the app's Expo SDK
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```bash
pnpm add @byarcadia-app/ui
pnpm expo install expo-glass-effect expo-symbols react-native-keyboard-controller
```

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

The app builds its `Haptics` with `createHaptics`, which the Package re-exports
([its Setup](https://github.com/byarcadia-app/foundation/tree/main/packages/haptics#setup)), and
renders `UiProvider` once, inside `HeroUINativeProvider`, which renders inside
keyboard-controller's `KeyboardProvider`:

```tsx
// src/app/_layout.tsx
import { UiProvider } from "@byarcadia-app/ui";
import * as GlassEffect from "expo-glass-effect";
import { router, Stack } from "expo-router";
import * as Symbols from "expo-symbols";
import { HeroUINativeProvider } from "heroui-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { haptics } from "@/utils/haptics";

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <HeroUINativeProvider>
        <UiProvider
          haptics={haptics}
          glassEffect={GlassEffect}
          symbols={Symbols}
          router={router}
          labels={{ goBack: "Go back" }}>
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

`UiProvider` reads both of expo-glass-effect's gates once, as it mounts: neither changes while the
app runs. Each `labels` entry is copy the app translates; `goBack` labels a back button.

| peer dependency                    | version |
| ---------------------------------- | ------- |
| `heroui-native`                    | ^1.0.0  |
| `react`                            | ^19.0.0 |
| `react-native`                     | >= 0.86 |
| `react-native-keyboard-controller` | ^1.21.0 |
| `react-native-reanimated`          | ^4.0.0  |
| `react-native-safe-area-context`   | ^5.0.0  |
| `uniwind`                          | ^1.0.0  |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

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
| `glassEffectStyle`   | `"regular"` | `clear` suits a FAB over rich content                                 |
| `useGlass`           | `true`      | `false` renders the fallback where glass renders, to compare the two  |
| `withHaptics`        | `true`      | `false` plays no haptic                                               |
| `isDisabled`         | `false`     | a disabled button takes no press and plays no haptic                  |
| `onPress`            |             | called after the haptic                                               |
| `className`          |             | on the glass view, or on HeroUI's `Button`                            |
| `testID`             |             | on the pressable                                                      |

The glass renders when both of expo-glass-effect's gates hold, `isLiquidGlassAvailable()` and
`isGlassEffectAPIAvailable()`, Reduce Transparency is off, `useGlass` holds and the variant is not
`plain`. Otherwise the button is HeroUI's `Button`:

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
- `plain` is legible only on the background, never over an image or scrolling content.
- `ghost` is the fallback's one transparent variant: HeroUI's `button.css` is unlayered, so a
  `bg-transparent` class would lose to `tertiary` in silence.
- The glass and HeroUI's `Button` each give their own press feedback; the glass skips HeroUI's
  scale animation.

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
- `IconButton` plays its own haptic, by size; it never wraps `Button`.
- `onPress` takes a function alone: HeroUI's prop also admits a Reanimated `SharedValue`, which
  nothing calls.

## BackHeader

`<BackHeader />` is the row above a standalone screen: the back chevron, and whatever the screen
puts opposite it. The chevron is an `IconButton`, `chevron.left` and `plain` by default: a bare
glyph on the background, never over content.

```tsx
<BackHeader>
  <Text>{t("onboarding.step", { step, total })}</Text>
</BackHeader>
<BackHeader side="end" icon="xmark" variant="default" accessibilityLabel={t("close")} />
```

| prop                 | default            | what it does                                            |
| -------------------- | ------------------ | ------------------------------------------------------- |
| `icon`               | `"chevron.left"`   | the SF Symbol name                                      |
| `variant`            | `"plain"`          | the `IconButton` variant; `default` draws a glass disc  |
| `side`               | `"start"`          | `start`, with the slot opposite; `end`, with no slot    |
| `children`           |                    | the slot opposite the button, on the `start` side alone |
| `accessibilityLabel` | `labels.goBack`    | what VoiceOver reads, from the provider unless given    |
| `fallbackHref`       | `"/"`              | where the press goes when nothing is under the screen   |
| `onPress`            | back, or a replace | replaces the router's press, where back is not a pop    |

- A press calls `router.back()` when `router.canGoBack()`, and `router.replace(fallbackHref)`
  otherwise. A deep link opens a screen alone in the stack, where `back()` does nothing and the
  chevron would be dead.
- `side="end"` closes a surface from the right corner, such as a paywall; its type takes no
  `children`.
- The row pads a disc 16 pt from the screen's edge, and a `plain` glyph 8 pt, since the glyph sits
  inside its 44 pt box.

## ScreenLayout

`<ScreenLayout padding />` is a screen's frame: the safe-area insets of its shape, the keyboard, and
the slots around the content. A screen computes no inset of its own.

```tsx
<ScreenLayout
  padding="standalone"
  header={<BackHeader />}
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

- `pager` has no gutter and no bottom inset: padding between a route's root and its pager breaks
  the pages' edge-to-edge layout. Its footer carries the gutter instead. Each page takes `step`.
- `step` has no top inset: the header above its pager took it.
- A `flow` header sits at the bare top inset, `pt-safe`, and the content below it drops its own.

### Scrolling

- `scrolls` defaults to `true`: the content scrolls in keyboard-controller's
  `KeyboardAwareScrollView`, which keeps a focused input above the keyboard.
- `scrolls={false}` suits a screen that must not move, such as a pager or a centred empty state.
  The content's insets land on a plain view.
- `scrolls="child"` suits content that is itself the scroll view, such as a list. The scaffold
  renders no scroll view and applies no inset: a frame with the gutter would clip what scrolls
  inside it. The child carries `screenContentClasses(padding, { flowHeader, footer })` on its
  content container: the padding the scaffold puts on its own content. `flowHeader` drops the top
  inset, which the header row takes; `footer` swaps the bottom inset for the gap.

```tsx
<ScreenLayout padding="standalone" scrolls="child" header={<BackHeader />}>
  <FlatList
    data={entries}
    renderItem={renderEntry}
    contentContainerClassName={screenContentClasses("standalone", { flowHeader: true })}
  />
</ScreenLayout>
```

`headerMode="floating"` lays the header over the content, which reserves the header's measured
height and passes under it as it scrolls. It suits content meant to run under the chrome, with a
glass chevron there, never a `plain` one. `scrollOffset` takes the content's offset, for a header
that reacts to it.

The props type refuses `headerMode="floating"` with `scrolls="child"`. The scaffold reserves the
header's height on the content it renders, and under `"child"` the scroll view is the child's:
the reserve would land outside it, so the content would never pass under the header, and the
child's own top inset would clear the status bar a second time. A screen whose content is itself
the scroll view takes a `flow` header.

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

## The re-exported Packages

The Package re-exports every export of `accessibility`, `haptics` and `color-scheme` as it is, such
as `useReduceTransparency`, `createHaptics` and `createColorScheme`. The app imports them from
`@byarcadia-app/ui` and installs none of the three beside it, so its `Haptics` always has the type
`UiProvider` takes. A major release of any of them is a major release of `ui`.

## Testing

The Package ships no `./testing` entry: the app's modules reach it only through `UiProvider`, so a
test passes fakes of them there. A fake `expo-glass-effect` answers both gates and renders
`GlassView` as a plain view; a fake `expo-symbols` renders `SymbolView` as one. The Package's
peers ship native code or plain JavaScript the app's tests swap whole; a stand-in holds at least
what the Package calls. `react-native-keyboard-controller` and `react-native-safe-area-context`
each ship their own mock, under `jest/`, which the app's tests can take as their stand-in:

| peer                               | the Package calls                                                                                                                                                                                                                                                                                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heroui-native`                    | `Button`, `Button.Label`, `cn` and `useThemeColor`                                                                                                                                                                                                                                                              |
| `react-native`                     | `View`, `Pressable`, `useWindowDimensions`, `measureInWindow()` on a `View` and on the scroll host `getNativeScrollRef()` returns, and `AccessibilityInfo` through `accessibility`                                                                                                                              |
| `uniwind`                          | `withUniwind`, in auto mode and with a manual `style` mapping, and `useUniwind`                                                                                                                                                                                                                                 |
| `react-native-reanimated`          | `Animated.View`, `useSharedValue`, `useDerivedValue`, `useAnimatedScrollHandler`, `useAnimatedStyle`, `makeMutable`, `withTiming`, `interpolate`, `Extrapolation`, and `get()` and `set()` on a shared value; `ReduceMotion`, `ReducedMotionConfig` and `useReducedMotion` through `accessibility`              |
| `react-native-keyboard-controller` | `KeyboardAwareScrollView` with `getNativeScrollRef()` and `scrollTo()` on its ref, `KeyboardStickyView`, `KeyboardEvents.addListener()` and `remove()` on the subscription it returns, `useReanimatedFocusedInput` and `useReanimatedKeyboardAnimation`, with `get()` on the `input` and `progress` they return |
| `react-native-safe-area-context`   | `useSafeAreaInsets`                                                                                                                                                                                                                                                                                             |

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
- `KeyboardEvents.addListener()` keeps each listener by its event name and still returns
  `{ remove }`. The test sends `keyboardWillShow` the keyboard's `height` and `duration`.

`scrollTo()` is already a mock on the Jest `ScrollView`, so it needs no stub and the test asserts on
it. The block scrolls only when it reaches below the band between the chrome and the lifted footer. The preset's window is
1334 points tall. The Jest `ScrollView` never fires `onScroll`, so each `scrollTo()` starts from an
offset of 0.

## Errors

The Package reports nothing and shows nothing. `ScreenLayout` and `useKeyboardSqueeze` read
nothing from `UiProvider`. Any other component or hook used outside it throws on its first
render: `IconButton is used outside UiProvider. Render UiProvider once, inside
HeroUINativeProvider in the root layout.` It is a setup error for the developer, never shown to the
person.

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent, `skills/byarcadia-app-ui/`,
beside `CHANGELOG.md`. It covers when to reach for each component, the setup in an Expo Router app,
the traps behind each rule and the migration between versions, for the version installed. Link it
into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
