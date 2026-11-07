# @byarcadia-app/ui

The layer byArcadia's iOS apps build on [HeroUI Native](https://heroui.com/docs/native): an
icon-only button on iOS 26 Liquid Glass with a HeroUI fallback, an SF Symbol tinted from the theme,
HeroUI's button with a haptic on each press, and a back header. `UiProvider` takes the app's haptics, its `expo-glass-effect` and `expo-symbols` modules, its
expo-router `router` and the labels a component shows, and each component reads them from it. The
Package colours only through the theme's tokens, runs on iOS alone, and re-exports
[`accessibility`](https://github.com/byarcadia-app/foundation/tree/main/packages/accessibility#readme),
[`haptics`](https://github.com/byarcadia-app/foundation/tree/main/packages/haptics#readme) and
[`color-scheme`](https://github.com/byarcadia-app/foundation/tree/main/packages/color-scheme#readme),
so an app installs and imports one Package for its UI.

The code comes from Grateful Me at
[`2776e746`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/2776e746bd34ed388565d9935d05118a8c7c58d5):
`icon-button.tsx`, `icon-symbol.tsx`, `button.tsx` and `back-header.tsx` under
`src/shared-components/ui/`, and `src/utils/navigation.ts`, with the rules in its
`docs/agents/liquid-glass.md` and `docs/agents/ui.md`. Grateful Me keeps its own copy.

## Setup

The app installs HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, then the Package
and the two Expo SDK modules it hands over. The Package never imports `expo-glass-effect` or
`expo-symbols`: each SDK's peer is all of `expo`, so their versions follow the app's Expo SDK
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```bash
pnpm add @byarcadia-app/ui
pnpm expo install expo-glass-effect expo-symbols
```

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
renders `UiProvider` once, inside `HeroUINativeProvider`:

```tsx
// src/app/_layout.tsx
import { UiProvider } from "@byarcadia-app/ui";
import * as GlassEffect from "expo-glass-effect";
import { router, Stack } from "expo-router";
import * as Symbols from "expo-symbols";
import { HeroUINativeProvider } from "heroui-native";

import { haptics } from "@/utils/haptics";

export default function RootLayout() {
  return (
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
  );
}
```

The safe-area insets come from HeroUI: `HeroUINativeProvider` renders a `SafeAreaListener` that
feeds them to Uniwind, inside the `SafeAreaProvider` expo-router mounts. The app adds no inset
wiring of its own.

`UiProvider` reads both of expo-glass-effect's gates once, as it mounts: neither changes while the
app runs. Each `labels` entry is copy the app translates; `goBack` labels a back button.

| peer dependency           | version |
| ------------------------- | ------- |
| `heroui-native`           | ^1.0.0  |
| `react`                   | ^19.0.0 |
| `react-native`            | >= 0.86 |
| `react-native-reanimated` | ^4.0.0  |
| `uniwind`                 | ^1.0.0  |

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
what the Package calls:

| peer                      | the Package calls                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------- |
| `heroui-native`           | `Button`, `Button.Label`, `cn` and `useThemeColor`                                    |
| `react-native`            | `View`, `Pressable`, and `AccessibilityInfo` through `accessibility`                  |
| `uniwind`                 | `withUniwind`, with a manual `style` mapping, and `useUniwind`                        |
| `react-native-reanimated` | `ReduceMotion`, `ReducedMotionConfig` and `useReducedMotion`, through `accessibility` |

## Errors

The Package reports nothing and shows nothing. A component or hook used outside `UiProvider`
throws on its first render: `IconButton is used outside UiProvider. Render UiProvider once, inside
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
