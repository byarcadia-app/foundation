# Buttons, icons, BackHeader, test ids and goBackOrHome

Part of the `byarcadia-app-ui` skill. Read it to add a close, back or floating button, a capsule or glass chrome of the app's own, a `BackHeader`, or a back that a deep link may leave with nothing under it.

## Contents

- [IconButton](#iconbutton)
  - [CapsuleButton](#capsulebutton)
  - [GlassChromeDisc and useLiquidGlass](#glasschromedisc-and-useliquidglass)
- [IconSymbol](#iconsymbol)
- [Button](#button)
- [Press feedback](#press-feedback)
- [BackHeader](#backheader)
- [Test ids](#test-ids)
- [goBackOrHome](#gobackorhome)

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
the native menu of an ellipsis in a header the screen draws. The parent sizes it, and the glyph lies
over it; where glass cannot render, the disc is the surface behind a hairline.

The menu is the `Menu` of `@expo/ui/swift-ui`, in a `Host` over the disc. The app adds `@expo/ui`
with `pnpm expo install @expo/ui`:

```tsx
// src/modules/entry/components/entry-menu.tsx
import { GlassChromeDisc } from "@byarcadia-app/ui";
import { Button, Host, Image, Menu } from "@expo/ui/swift-ui";
import { accessibilityLabel, contentShape, frame, shapes } from "@expo/ui/swift-ui/modifiers";
import { View } from "react-native";

<View className="size-11">
  <GlassChromeDisc />
  <Host style={{ width: 44, height: 44 }}>
    <Menu
      label={
        <Image
          systemName="ellipsis"
          size={18}
          color={foreground}
          modifiers={[
            frame({ width: 44, height: 44 }),
            contentShape(shapes.circle()),
            accessibilityLabel(t("more")),
          ]}
        />
      }>
      <Button label={t("share")} systemImage="square.and.arrow.up" onPress={share} />
      <Button label={t("delete")} systemImage="trash" role="destructive" onPress={remove} />
    </Menu>
  </Host>
</View>;
```

`foreground` is `useThemeColor("foreground")` of HeroUI. The `frame` and the `contentShape` make the
whole disc the target, not the glyph alone. Under a native bar the menu is expo-router's
`Stack.Toolbar.Menu`, in a `Stack.Toolbar`, and takes no disc: iOS draws the glass of its bar.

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

`Button` is HeroUI's `Button`, with the provider's `haptics.light()` on each
press, before the app's `onPress`. `Button.Label` is HeroUI's, beside it. A filled call to action
is a moment worth feeling; the app imports `Button` from `@byarcadia-app/ui`, never from
`heroui-native`.

```tsx
<Button onPress={() => router.push("/post/new")}>
  <Button.Label>{t("home.cta")}</Button.Label>
</Button>
```

- Above the default text size HeroUI's fixed height becomes the least height, so the button grows
  with a label that wraps; at the fixed height iOS drops the lines it has no room for. An icon-only
  button keeps its square.
  - Below the accessibility sizes a button that sets its own height keeps it: by an `h-`, `min-h-`,
    `max-h-` or `size-` class, or by a height in a `style` object. A `style` function is not read.
    Give a `min-h` class `h-auto` beside it, so the button grows too.
  - At the accessibility sizes a taller height class of the app's own wins, a shorter one stops at
    HeroUI's height, and the button takes a padding of its own above and below the label.
  - In a row with no `items-*` class a grown button stretches to the row's height, as React Native
    stretches any view of no fixed height. Give the row `items-center`.
- `@byarcadia-app/ui/styles` centres the lines of every button label.
- A disabled button takes no press, so it plays no haptic.
- The haptic plays through the app's `Haptics`, behind the app's own haptics switch.
  [`hasPressHaptics={false}`](haptics.md#press-haptics) on the provider turns it off.
- `IconButton` plays its own haptic, by size, and `CapsuleButton` the `light` one; neither wraps
  `Button`.
- `onPress`, `onPressIn` and `onPressOut` take a function alone: HeroUI's props also admit a
  Reanimated `SharedValue`, which nothing calls.
- It presses at the app's [`pressFeedback`](#press-feedback). An `animation.scale` object on the call site
  merges over it field by field, its `timingConfig` too; `highlight` and `ripple` pass as given.
  `animation={false}`, `"disabled"`, `"disable-all"`, `scale: false` and `feedbackVariant="none"`
  turn the press off.

## Press feedback

`pressFeedback` is optional and sets the press of every HeroUI pressable once, for the whole app.
HeroUI's own config can only turn every animation off, and it reads the press per component, from
each one's `animation` prop. `UiProvider` takes the app's value, and the Package hands it to
[`Button`](#button), to the fallback and `plain` variant of `IconButton`, to
`CapsuleButton`'s fallback and to a `ScrollHeader` title that takes a tap.

```tsx
// src/providers/ui-providers.tsx
import { Easing } from "react-native-reanimated";

const PRESS = { scale: 0.97, duration: 160, easing: Easing.bezier(0.23, 1, 0.32, 1) };

<UiProviders {...props} pressFeedback={PRESS} />;
```

| field      | what it does                                                        |
| ---------- | ------------------------------------------------------------------- |
| `scale`    | the scale while pressed, such as `0.97`                             |
| `duration` | the milliseconds to that scale and back                             |
| `easing`   | a Reanimated easing; HeroUI's `Easing.out(Easing.ease)` when absent |

- The press has the same depth at every width. HeroUI deepens a narrow press by `300 / width`, so
  0.97 would reach 0.80 on a 44 pt button; with `pressFeedback` the Package turns that off.
- Under Reduce Motion nothing scales: HeroUI turns its scale and its highlight off together. These
  pressables dim to 60% while the finger is down instead, at once, with or without `pressFeedback`.
- Liquid Glass keeps its own native press: `IconButton` and `CapsuleButton` on glass take none.
- Without `pressFeedback`, each pressable presses as HeroUI does by default: 0.985 over 300 ms,
  deepened by width.
- `UiProvider` reads the three fields, not the object, so an object written inline re-renders no
  pressable.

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
`SettingsRow`, `SwitchRow`, `LanguageRow` and `UsageSwitch` put it on the pressable of the row,
and `HelpSection` takes `testIDs` for its three.
`ScreenLayout` takes `testID` too, for its scroll view, or for content that does not scroll.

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
