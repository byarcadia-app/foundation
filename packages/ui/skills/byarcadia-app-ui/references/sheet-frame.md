# SheetFrame

Part of the `byarcadia-app-ui` skill. Read it to give a native sheet its frame: a form sheet as tall as its content, or a sheet whose own scroll view fills it.

## Contents

- [SheetFrame](#sheetframe)
  - [Which frame a sheet takes](#which-frame-a-sheet-takes)
  - [A sheet as tall as its content](#a-sheet-as-tall-as-its-content)
  - [A sheet its child fills](#a-sheet-its-child-fills)
  - [Toasts over a sheet](#toasts-over-a-sheet)
  - [What stays in the app](#what-stays-in-the-app)
  - [Traps](#traps)

## SheetFrame

`<SheetFrame>` frames the content of a native sheet, so the app writes no side inset, no height cap
and no footer of its own. It draws no background: the ground is the screen's `contentStyle`, from
[`useFormSheetOptions`](native-options.md) or a `sheet` variant of `useBarOptions`. It renders
no route and holds no text, and it needs no `UiProvider`.

| prop                        | `fits`      | default   | what it does                                                           |
| --------------------------- | ----------- | --------- | ---------------------------------------------------------------------- |
| `fits`                      |             | `"sheet"` | `"sheet"` fills the sheet; `"content"` is as tall as its content       |
| `testID`                    | both        |           | on the view that holds the content and the footer                      |
| `barHeight`                 | `"content"` | `0`       | the height of a transparent native bar, which the content starts under |
| `footer`                    | `"content"` |           | below the content, outside the scroll area, always in view             |
| `contentContainerClassName` | `"content"` |           | merged over the content's `gap-6 px-4 pt-4 pb-4`                       |
| `footerClassName`           | `"content"` |           | merged over the footer's `px-4 pt-4 pb-4`                              |

### Which frame a sheet takes

| the sheet                                                                     | its frame                                                 |
| ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| a form sheet with the detents `"fitToContents"`                               | `<SheetFrame fits="content">`                             |
| a page sheet, or a form sheet with detents, under a native bar                | `<SheetFrame>` around the app's own scroll view           |
| a page sheet with a header of `ui`, a FAB or a footer that rides the keyboard | [`ScreenLayout`](screen-layout.md) with `padding="sheet"` |
| a screen of Settings                                                          | [`SettingsSheet`](settings.md#settingssheet)              |

Each takes the side insets itself, by [one rule](screen-layout.md#the-side-insets), so a sheet takes
one frame and never one inside another.

### A sheet as tall as its content

```tsx
<Stack.Screen
  name="rename"
  options={{ ...useFormSheetOptions(), headerShown: true, headerTransparent: true }}
/>
```

```tsx
import { useHeaderHeight } from "expo-router/react-navigation";

export function RenameSheet() {
  const barHeight = useHeaderHeight();

  return (
    <SheetFrame fits="content" barHeight={barHeight} footer={<SaveButton onPress={save} />}>
      <NameField />
    </SheetFrame>
  );
}
```

- iOS sizes the sheet by the frame. Up to the tallest sheet the device allows, nothing scrolls. Past
  it, as at the accessibility text sizes, the content scrolls and the footer stays.
- iOS counts no transparent bar in the height of the sheet, so the frame holds its room: pass
  `barHeight`. A sheet with no native bar leaves it out. Under an opaque bar react-native-screens
  adds the bar's height itself, which the frame cannot see, and a long sheet's footer ends below the
  screen: keep the bar transparent.
- iOS keeps the home indicator's inset below the frame. With no footer the content scrolls through
  it to the sheet's edge and ends clear of it. Pass no `pb-safe` in either class.
- The keyboard lifts a short sheet whole. A sheet with no room to rise ends above the keyboard, with
  the footer on it and the content scrolling. A tap on a button acts while the keyboard is up.

### A sheet its child fills

```tsx
<SheetFrame testID="language">
  <ScrollView contentInsetAdjustmentBehavior="automatic">{languages}</ScrollView>
</SheetFrame>
```

The app picks the height, by a page sheet or by `detents`. The child is the scroll view or list, or
holds it, and takes its own gutter, bar and keyboard: the frame adds the side insets alone.

### Toasts over a sheet

With `focus` on `UiProviders`, a bottom toast [stands over the footer](providers.md#where-a-toast-stands)
of a `fits="content"` frame, or over the home indicator's inset with no footer, and the frame's
content scrolls clear of it. In a `fits="sheet"` frame the app's scroll view takes that room from
`useToastRoom()`.

### What stays in the app

- The close button: its icon in the native bar, its label and where it leads.
- The wait for a sheet that has arrived, before a field takes the keyboard: the navigator's
  `transitionEnd`.

### Traps

- The side insets are the frame's padding, which an absolute child of a `fits="sheet"` frame ignores,
  whether `right-0` or `self-end` places it: on iPhone Duo an index at the edge of a list stands under
  the status bar's column. Put the list and the absolute child in one wrapper that fills the frame.
  The frame exports no inset to add by hand, and the window's own is too large for a sheet.

  ```tsx
  <SheetFrame>
    <View className="flex-1">
      <ScrollView>{rows}</ScrollView>
      <LetterIndex className="absolute right-0 top-10" />
    </View>
  </SheetFrame>
  ```

- The child of a `fits="content"` frame is no scroll view: the frame scrolls it. `flex-1` and
  `grow` have no height to fill there, since the content gives the sheet its height.
- With the keyboard up on an iPhone on its side, a native bar and a footer leave the content about
  12 pt, too little for a field. A sheet with a field that turns leaves out the bar or the footer
  there.
- On iPhone Duo, content that gets shorter as it narrows, such as a picture as wide as the sheet, can
  keep the side insets though the sheet ends up below the status bar's column. Without them the
  sheet would be tall enough to need them again. Such a sheet changes height twice as it opens.
