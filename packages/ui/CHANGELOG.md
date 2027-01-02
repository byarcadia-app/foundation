# @byarcadia-app/ui

## 0.33.6

### Patch Changes

- cfbc4ef: An unknown link no longer closes an unread onboarding in an app that follows the skills.
  `byarcadia-app-stack-rules` and `byarcadia-app-ui` say that an onboarding opened as a modal over the
  first screen needs `createRedirectSystemPath` in `+native-intent.tsx`, with no `FirstRunGate`.

  An app with such an onboarding and no guard adds it, with its own flag:

  ```ts
  // src/app/+native-intent.tsx
  import { createRedirectSystemPath } from "@byarcadia-app/ui";

  import { getStored } from "@/infra/storage";

  export const redirectSystemPath = createRedirectSystemPath({
    isComplete: () => getStored("onboardingComplete"),
  });
  ```

  Until the flag is true the guard stops every link, one to a real screen too: it drops a link to the
  open app, and a link that opens the closed app goes to the first screen.

## 0.33.5

### Patch Changes

- 2831651: The samples of the Package skills use the small helpers the Starter holds over an app's reads and writes: `useWrite` in `src/db/hooks/`, `useReportedError` in `src/infra/error-reporting/` and `readsAsOne` in `src/infra/query-client/`. Each sample also says how an app without them writes its own.

  Nothing breaks, and an app changes nothing.

## 0.33.4

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.33.3

### Patch Changes

- 656f11c: A bottom toast covers no button of a `ScreenState`. The parts of the state rise until they end clear of the toast and go back as it leaves, with any `scrolls` of the `ScreenLayout`, as a list's `ListEmptyComponent`, in a sheet and on a page of a `SwipePager`. Where the state has too little height, as at large text, the parts scroll clear: in the state, or in the scroll view around it, which takes its room from `useScreenScroll()` or `useToastRoom()` as before. Under Reduce Motion nothing animates.

  Nothing breaks, and an app that passes `focus` to `UiProviders` changes nothing. An app that moved a `ScreenState` off a toast itself can drop that code. A test that reads the classes of the content finds `contentContainerClassName` and `contentContainerStyle` on the view inside the scroll view's content container.

## 0.33.2

### Patch Changes

- 9ba4de8: The skills close what a new app met by hand. Nothing breaks.

  - `byarcadia-app-design`: a screen is done once it was seen where it is tightest, on the smallest iPhone, in the longest language and at the largest text size.
  - `byarcadia-app-stack-rules`: one line for each Package says when to install it, since a Package that is not installed brings no skill.
  - `byarcadia-app-app-setup` and `byarcadia-app-release` say when to set `EXPO_PUBLIC_APP_STORE_ID`, without which Settings shows no Rate and no Share, and `byarcadia-app-polish` takes the lowest iOS from `ios.deploymentTarget`.
  - `byarcadia-app-storage` lists what "Delete all data" forgets: files made for a share, files still being made, and iCloud copies that show up later.
  - The samples of `byarcadia-app-database`, `byarcadia-app-storage` and `byarcadia-app-ui` import the database through `@/db`, as the Layers ask, and the migration gate stands in `src/db/database-gate.tsx`.

## 0.33.1

### Patch Changes

- 5e934e1: A bottom toast covers no centred button of a `ScreenLayout`. Content that ends under a toast rises
  until it ends clear of it, with `scrolls={false}` or in a screen that scrolls and has nothing to
  scroll, and goes back as the toast leaves. Content that fills the screen stays. Under Reduce Motion
  nothing animates.

  In a `ScreenLayout` sheet that iOS fits to its content, a toast stands 6 pt over a button pinned with
  `useToastAnchor`, and over the footer: it stood lower by the home indicator's inset and hid the label.
  In every sheet the button is measured again as iOS resizes the sheet, so a toast no longer stands at
  the height the sheet had before.

  Nothing breaks, and an app that passes `focus` changes nothing. A hand-written test stand-in of
  `KeyboardAwareScrollView` hands `innerViewRef` the view that holds its content, or a test sees no
  content rise.

## 0.33.0

### Minor Changes

- c59cc18: `UiProviders` takes `focus`, expo-router's `useIsFocused` in an object, and a toast at the bottom then
  stands over what the screen in front ends with: a native tab bar, the footer or the `fab` of a
  `ScreenLayout`, the footer of a `SheetFrame`, or the edge of a sheet. `useToastAnchor` keeps it over a button pinned outside a footer.
  While a toast is up, the content of the screen scrolls clear of it, and `useToastRoom` gives that room
  to a scroll view of the app's own. An app that passes `focus` drops its list of routes and the
  `bottom` of its `toastInsets`. Nothing breaks: without `focus` every toast stays at `toastInsets`.

## 0.32.1

### Patch Changes

- 06c4495: A `SheetFrame` with `fits="content"` and no footer scrolls its content through the home indicator's
  inset to the edge of the sheet, and the content still ends clear of it. The scroll area ended above
  the inset, and the blank strip there could hide that a line was left, as on a folded iPhone Duo. The
  height of the sheet stays the same. The skill also says how an absolute child of a `SheetFrame` keeps
  clear of the side insets. Nothing breaks.
- 59459fc: With Reduce Transparency on, the solid band of `ScrollHeader`, and so of `SheetBand` and
  `SettingsSheet`, stands on the ground of its screen: the colour of the `ScreenLayout`'s `className`,
  or without one `--color-overlay` with `padding="sheet"` and `--color-background` elsewhere. It was
  `bg-background` everywhere, a patch of another colour in a sheet. A sheet whose route's
  `contentStyle` sets another colour passes it as `className`. Nothing breaks.
- 59459fc: `createRedirectSystemPath` stops a link the router cannot read, such as
  `myapp://expo-development-client/?url=http%3A%2F%2F%5B`, which ended a Release app at launch. A cold
  one opens `gateHref`, and one that reaches the open app is dropped; every other link passes as
  before. An app that checks the address itself after the gate can delete that check. Nothing breaks.

## 0.32.0

### Minor Changes

- 3891b62: `SettingsRow`, `SwitchRow`, `LanguageRow` and `UsageSwitch` take `testID`, on the pressable of the
  row. A replay then finds a row by its id, not by a label that carries the value and changes with the
  language. `HelpSection` takes `testIDs`, with an id for `rate`, `share` and `contact`. Nothing breaks.

  ```tsx
  <SettingsRow
    testID="settings.calibration"
    title="Calibration"
    value="0.0 dB"
    isStacked={isStacked}
  />
  ```

- 3891b62: `SettingsRow` takes `accessibilityRole="text"`. A row whose `control` is only drawn, such as a
  placeholder bar while a value loads, has nothing to press, and VoiceOver now reads it as text where
  the app says so. A row with a `control` that names no role stays a button. Nothing breaks.

  ```tsx
  <SettingsRow
    title="Last copy"
    control={<PlaceholderBar />}
    accessibilityRole="text"
    accessibilityLabel="Last copy, loading"
  />
  ```

- 3891b62: A pushed screen of a `SettingsSheet` may draw an action at the end of its band, in place of the ×. It
  passes `end` with its `backLabel`, and no `closeLabel` or `onClose`. `SheetBand` takes `end` too, with
  `canClose={false}`. A screen without `end` keeps its ×. Nothing breaks.

  ```tsx
  <SettingsSheet
    title="Places"
    backLabel="Back, Settings"
    end={<IconButton icon="plus" accessibilityLabel="Add a place" onPress={addPlace} />}>
  ```

### Patch Changes

- 3891b62: The skill shows the native menu for an ellipsis, in place of HeroUI's: the `Menu` of
  `@expo/ui/swift-ui` in a `Host` over `GlassChromeDisc` in a header the screen draws, and
  `Stack.Toolbar.Menu` in a native bar. No code changes.
- 3891b62: The soft header of a `ScreenLayout` with `padding="sheet"` fades into the ground of its sheet: the
  colour of the layout's `className`, or `--color-overlay` without one, as the sheet's footer does. It
  faded into `--color-background` without a `className`, which showed as a patch at the sheet's top.

  No signature changes. A sheet that is not on the overlay, such as one on the `contentStyle` of
  `useScreenOptions`, passes its colour as the `className`:

  ```tsx
  <ScreenLayout padding="sheet" className="bg-background" headerMode="floating" header={<SheetBar />}>
  ```

## 0.31.0

### Minor Changes

- 9d3aa48: `SheetFrame` frames a native sheet, so an app writes no side inset, height cap or sheet footer of its
  own. With `fits="content"` a form sheet is as tall as its content, scrolls past the tallest sheet and
  ends above the keyboard, with its `footer` always in view. By default the frame fills the sheet and
  the app's own scroll view stands clear of the side insets.

  ```tsx
  <SheetFrame fits="content" barHeight={useHeaderHeight()} footer={<SaveButton />}>
    <NameField />
  </SheetFrame>
  ```

  Nothing breaks. `byarcadia-app-stack-rules` names `SheetFrame` among the frames of a sheet.

## 0.30.1

### Patch Changes

- a110c70: The footer of a `ScreenLayout` lifts only while the keyboard has a height. After iPhone Duo folded or
  unfolded under an open sheet, it could stay lifted with no keyboard on the screen: its last line was
  cut, and it stood on another ground. Nothing breaks.
- a110c70: The footer of a `ScreenLayout` with `padding="sheet"` stands on the ground of its sheet, lifted and at
  rest. Its layer and the fade of the content into it take the colour of the layout's `className`, or
  `--color-overlay` without one, in place of `--color-background`.

  No signature changes. A sheet that is not on the overlay, such as one on the `contentStyle` of
  `useScreenOptions`, passes its colour as the `className`:

  ```tsx
  <ScreenLayout padding="sheet" className="bg-background" footer={<Save />}>
  ```

## 0.30.0

### Minor Changes

- 0da52ed: `UiProvider` and `UiProviders` take `headerEdge`. With `"soft"`, the band of every `ScrollHeader`,
  `SheetBand` and `SettingsSheet` fades content out under the header, in the screen's own colour, with
  no hairline and no step of blur. Each of the three takes a `headerEdge` of its own, which wins over
  the provider's. Without it a header keeps its blur and its hairline.

  ```tsx
  <UiProviders headerEdge="soft" {...props} />
  ```

  A screen or sheet whose colour is not `--color-background` passes it as the `className` of its
  `ScreenLayout`, as `SettingsSheet` does with `bg-overlay`, and the fade takes it from there.

## 0.29.0

### Minor Changes

- 4079e70: **Breaking:** `useScreenScroll()` returns `onLayout` too, so a child scroll view with an `onLayout`
  of its own ahead of the spread no longer type checks. Call both after the spread:

  ```diff
  - <Animated.FlatList onLayout={measureList} {...scroll} />
  + <Animated.FlatList
  +   {...scroll}
  +   onLayout={(event) => {
  +     scroll.onLayout(event);
  +     measureList(event);
  +   }}
  + />
  ```

  A floating header goes back to rest when another child scroll view takes the place of a scrolled
  one, such as a list after its Screen State: the offset, and the `scrollOffset` the screen passes,
  return to 0. An `onLayout` of the child's own that stands after the spread and leaves out
  `scroll.onLayout` keeps the old offset until the first scroll.

### Patch Changes

- 4079e70: A `ScrollHeader` title keeps clear of what stands in its row. Where a button or a label of the row
  reaches further in than 60 pt from an edge, such as a second trailing button, the title keeps 8 pt
  from it, stays centred and ends with an ellipsis. A title that fits clear of the row's buttons stays
  where it is. The header reads the row itself, so the screen passes nothing.

## 0.28.0

### Minor Changes

- ff4b968: `SettingsRow` takes `isDisabled`, which mutes the title, takes no press and tells VoiceOver that the row is dimmed.

  A row with neither `onPress` nor a `control`, such as "Last copy, Dec 12", reads as text in VoiceOver, not as a button that does nothing. Nothing breaks: no export or prop changes, and no code has to change. A row that should read as a button all the same passes `accessibilityRole="button"`, and a test that finds such a row by its `button` role finds it as `text`.

- ff4b968: `showConfirm`, also on `useAlerts()`, shows a cancel button and a plain button that acts, such as Try Again. It takes what `showDestructiveConfirm` takes, which draws that button as destructive. Nothing breaks.
- ff4b968: `SwitchRow` and `UsageSwitch` take `onColors`, the `track`, the `thumb` or both of an on switch, each by palette token, as `offColors` takes the off ones. Nothing breaks: without it a switch draws as before.

## 0.27.0

### Minor Changes

- ac5497b: `UiProviders` takes `toastInsets`, HeroUI's toast insets, so a bottom toast can stand above a native
  tab bar: `toastPlacement="bottom"` with `toastInsets={{ bottom: 90 }}`. An edge it names replaces
  HeroUI's distance from that edge of the screen, the safe area inset included. Nothing breaks: without
  the prop every toast sits where it did.

## 0.26.2

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.
- 845f17e: `ui` is tested on `heroui-native` 1.1.2 and `tailwind-merge` 3.7.3, and no export changes. An app that takes these
  versions draws differently:

  - A card, such as a `SettingsSection` or HeroUI's `Card`, and a `primary` field, such as an input, a select or a
    checkbox, have a 1px ring and a faint drop in place of the soft shadow. In dark mode, where they had neither, they
    have both.
  - A `secondary` or `tertiary` `Card` or `Surface` has no shadow and no ring.
  - A field of the `secondary` variant and the track of primary tabs have a see-through fill.
  - An `Input`, `TextArea`, `InputOTP`, `Checkbox`, `Radio` or `RadioGroup` with no `variant` inside a `Card` or another
    surface draws as `primary`, not `secondary`. Pass `variant="secondary"` to keep it.
  - A font size in `classNames` drops `ui`'s line height on that part: a size in brackets takes the font's own, and one
    such as `text-lg` brings its own. Name a `leading-*` beside the size to set one.

  `heroui-native` 1.1.2 also accepts `tailwind-variants` 4, which this repository does not test.

## 0.26.1

### Patch Changes

- e9dcf3f: The title of `CrashScreen` grows with Dynamic Type as an iOS `title2` does, as the title of `ScreenState` does. At the largest text on the smallest iPhone, "Something went wrong" no longer breaks inside a word. A longer single word, such as "schiefgelaufen", still can.

## 0.26.0

### Minor Changes

- fa84b69: **Breaking:** a `ScreenLayout` with `scrolls={false}` under a native header adds no top inset. The inset left an empty band under an opaque bar. Under a transparent bar, which is what iOS 26 draws by default, such a screen starts at the screen's top edge, so make its bar opaque or leave `scrolls` at its default.

  ```diff
    <Stack.Screen
  -   options={{ headerShown: true }}
  +   options={{ headerShown: true, headerTransparent: false }}
    />
  ```

  Also fixed, and breaking nothing:

  - `@byarcadia-app/ui/styles` centres the lines of every button label.
  - `ScreenState.Title` grows as an iOS `title2` does, so iOS breaks fewer long words at the accessibility text sizes.

### Patch Changes

- b88533b: The `byarcadia-app-ui` skill says what an app wires for a native header and the status bar to follow light and dark: expo-router's `ThemeProvider` around the root `Stack`, and a `statusBarStyle` screen option. Without the theme a header stays light in dark mode, whatever `useBarOptions` colours. Without the option a scheme chosen in the app can leave the status bar black on a dark ground. No code changes. An app made from the Starter holds the wiring; an app that is set up already adds it as the skill shows.
- df697b3: Above the default text size `Button` grows with a label that wraps. At HeroUI's fixed height iOS drops the lines it has no room for, so a label of two lines shows its first line alone.

  - A label of one line keeps HeroUI's height below the accessibility text sizes, and at the default size nothing changes.
  - Below the accessibility sizes a button that sets its own height, by class or in `style`, stays as it is. At them a height class shorter than HeroUI's own stops at HeroUI's.
  - In a row with no `items-*` class a grown button stretches to the row's height, so give such a row `items-center`.

  Nothing breaks: no export or prop changes.

- af2b51c: The README is shorter. Its Exports table gives the exports of one job one row and lists `useBarMaterial`, and the `UiProviders` example of its Setup stands in `references/providers.md` of the Package skill. Nothing breaks: no export changes.

## 0.25.0

### Minor Changes

- a2dc465: `ScreenState` draws the look of a Screen State, such as empty or failed, from parts, as a HeroUI Native component is composed: `ScreenState.Drawing`, `ScreenState.Title`, `ScreenState.Description` and `ScreenState.Actions`, each with a `className`. The drawing, the words and the actions are the app's. VoiceOver reads the title as a heading and skips the drawing, and the state scrolls where its room is less than its content, as at the accessibility text sizes. It stands in a screen's `ScreenLayout` or in a part of one, such as a list's `ListEmptyComponent`. Nothing breaks.
- 4d8df55: `ui` adds three ready motions that wrap any view: `EntranceMotion` fades and lifts it in,
  `WorkingMotion` breathes it for as long as it is mounted, and `SuccessMotion` pops it in with a
  bounce. Under Reduce Motion the entrance and the success only fade, and the loop stands still.
  Nothing breaks: a view with no motion draws as before.
- 00a53e0: `QueryScreenState` picks what a screen that reads data shows from its query result, such as TanStack Query's: the content, or the Screen State. It does not compile without its `loading`, `empty` and `failed` forms. A failed refresh keeps the data on the screen with a small notice, which a list places itself under `noticePlacement="content"`, a failed first read offers `retry`, and `loading` appears only after 300 ms. A test that fakes `heroui-native` and renders it adds `Alert`. Nothing breaks.

### Patch Changes

- 04a39ad: A `sheet` screen takes the side insets only where the side column covers it: one that starts below
  the clock and the Dynamic Island of the folded iPhone Duo, such as a short form sheet, keeps its full
  width until the keyboard lifts it to them. A tall sheet, a full screen and a phone without the column
  are as before. Nothing breaks: an app drops any side padding of its own for a `ScreenLayout` with
  `padding="sheet"`.

## 0.24.0

### Minor Changes

- 0a402b8: `SwitchRow` and `UsageSwitch` take `offColors`, so an app draws an off switch as its design does: `track` and `thumb`, each a palette token such as `--color-surface-tertiary`, which follows light and dark. The entry exports their type, `SwitchOffColors`. Nothing breaks: a switch without them draws as before.

## 0.23.0

### Minor Changes

- 37848ff: `HelpSection` takes `classNames`, so an app sizes it like its other settings rows: `row` and `title` for its three rows, `card` and `separator` for its card, each merged over ui's own. The entry exports their type, `HelpSectionClassNames`. Nothing breaks: a card without them draws as before.

## 0.22.0

### Minor Changes

- e0ca8a1: `useBarOptions` takes `variant: "clear-sheet"`, for the `Stack` of a sheet whose pages scroll under
  the bar: a transparent bar with no hairline, over screens on `--color-overlay`. An app that spreads
  `"clear"` and writes that `contentStyle` by hand passes `"clear-sheet"` and drops the line.

### Patch Changes

- b809b00: `SettingsRow` names itself to VoiceOver by its `title`, `subtitle` and `value`, so it no longer reads the name of the symbol of its `icon`, `suffix` or `control`. A row whose `control` shows words of its own passes them in `accessibilityLabel`.

## 0.21.0

### Minor Changes

- ef60d63: `LanguageRow` takes `classNames`, the same as `SettingsRow`, so an app sizes it like its other
  settings rows. Without it the row draws as before.

## 0.20.0

### Minor Changes

- 748f832: **Breaking:** under a native header, the content of `ScreenLayout`'s own scroll view keeps its own
  height instead of growing to the view's. iOS adds its insets around that content, so a screen whose
  content fits scrolled by them; it now stays still. A screen that fills or centres its content there,
  with `flex-1`, `mt-auto` or `justify-center`, asks for the growth, and scrolls by the insets as before:

  ```diff
  - <ScreenLayout padding="standalone">
  + <ScreenLayout padding="standalone" contentContainerClassName="grow">
  ```

  `useBarOptions` takes a `variant`: `"clear"` for a transparent bar with no hairline, and `"sheet"` for
  the bar and the screens of a sheet's `Stack` on `--color-overlay`. `useFormSheetOptions` takes
  `detents`, such as `[0.6, 1]`, and `hasGrabber`. The entry exports `BarVariant` and `FormSheetConfig`.

## 0.19.0

### Minor Changes

- 4c4beb1: Exports `EdgeFade`, the content of a scroll view fading into the background at its top or bottom
  edge. It draws the Uniwind gradient from the `--background` token, so an app needs no
  `react-native-svg`. `ScreenLayout`'s footer fade is drawn with it.
- 0ec7ca7: **Breaking:** `useGuardedWrite` takes the app's `Operation` union as a type argument, the way
  `createErrorReporter<Operation>()` takes it, and its `operation` is a tag of that union. A tag outside
  the union fails `tsc`, and so does a call that names no union. Write each call as
  `useGuardedWrite<Operation>("entry.save", notice)`, and add to the union each tag it lacks.

  ```diff
  - const guard = useGuardedWrite("saveEntry", notice);
  + const guard = useGuardedWrite<Operation>("entry.save", notice);
  ```

- ccb86cb: Exports `LanguageRow`, the settings row "App language" that opens the app's page in iPhone
  Settings. It labels itself for VoiceOver, and reports a Settings page iOS cannot open to
  `UiProvider`'s `onError` as `ui.languageRow.open`.
- 07dc4fd: `ui` exports the screen options of a native bar and of a form sheet next to `useScreenOptions`:
  `useBarOptions`, `useSearchBarOptions`, `useBarMaterial` with `barMaterial`, and `useFormSheetOptions`.
  An app spreads them into its `options` instead of writing them inline in its layout.
- 1bccfe9: `ui` exports `PagerDots`, the dots under a `SwipePager`, so an introduction no longer draws its own.
  The dots are one accessible image whose label the app gives through `label`; `classNames.dot` and
  `classNames.activeDot` style them.

## 0.18.0

### Minor Changes

- 576a89c: `UiProvider` and `UiProviders` take `hasPressHaptics`. `false` silences the haptic that `Button`,
  `IconButton`, `CapsuleButton` and a `ScrollHeader` title play on each press, for an app that plays its
  own where the screen changes. Without it they play as before.

  Under Reduce Motion those pressables dim while pressed. HeroUI turns its highlight off there together
  with the scale, so a press showed nothing. Liquid Glass keeps its native press.

- cd9d3e6: **Breaking:** `ScreenLayout` draws no root view, so a native large title collapses, and the app's
  `Stack` draws the screen's background.

  `UiProvider` and `UiProviders` require `headerShownContext`, and `ScreenLayout` throws outside them.
  Under a native header its scroll view takes iOS's insets.

  ```diff
  + import { HeaderShownContext } from "expo-router/react-navigation";

  - <UiProviders {...modules}>
  + <UiProviders {...modules} headerShownContext={HeaderShownContext}>
  ```

  ```diff
  - <Stack />
  + <Stack screenOptions={useScreenOptions()} />
  ```

  `className` and `testID` go to the scroll view, or to the content of a screen that does not scroll,
  not to a root view. Move a class that laid out the root to `contentContainerClassName`.

  `screenContentClasses` takes `nativeHeader`, and an Acknowledgements content takes `className`.
  A `SettingsSheet` with `scrolls="child"` keeps its colour once the child spreads `useScreenScroll()`.

  Under `scrolls="child"`, `useScreenScroll()` returns everything the child scroll view takes, and
  `headerReserve` is `contentContainerStyle`:

  ```diff
  - const { onScroll, headerReserve } = useScreenScroll();
  - <Animated.FlatList
  -   onScroll={onScroll}
  -   contentContainerStyle={headerReserve}
  -   contentContainerClassName={screenContentClasses("sheet")}
  - />
  + const scroll = useScreenScroll();
  + <Animated.FlatList {...scroll} />
  ```

- cb5ce78: `SwitchRow` takes `classNames` with `row`, `title`, `switch` and `thumb`, so the app sets the size of
  the row, its title, the switch and its thumb. The entry exports their type, `SwitchRowClassNames`.
  Without them the row and the switch look the same.

### Patch Changes

- cd01eca: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-ui/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.17.2

### Patch Changes

- ae58fed: `CrashScreen` keeps its title, message and button clear of a side safe-area inset, such as iPhone Duo's rail, and centres them in the room beside it. An iPhone with no side inset looks the same.

## 0.17.1

### Patch Changes

- fc3880f: `SwipePager` bundles with Metro for iOS again: its pan gesture config holds no spread, which the Worklets Babel plugin rejects in a gesture hook.

## 0.17.0

### Minor Changes

- f9bdedf: **Breaking:** the `react-native-gesture-handler` peer drops 2.x. `SwipePager` builds on its hook API, which 2.x lacks, and Expo SDK 58 bundles 3.x. An app on 2.x moves to 3.x with `pnpm expo install react-native-gesture-handler`.

  ```diff
  - "react-native-gesture-handler": "^2.28.0 || ^3.0.0"
  + "react-native-gesture-handler": "^3.0.0"
  ```

  `SwipePager` renders pages that follow the finger, past a rubber band at either end, and settle with the 0.4 s spring, a slight bounce after a flick. Under Reduce Motion a 40 pt swipe or a flick changes the page with a 200 ms cross-fade, and nothing springs. `claims` keeps a touch that starts on one of the app's views, such as a slider, from turning the page. A throw from `onPageChange` reaches `onError` as `"ui.swipePager.pageChange"`, a new `UiOperation` tag.

## 0.16.0

### Minor Changes

- 7180777: **Breaking:** every `onError` of the Package gets a namespaced `UiOperation`, `ui.<unit>.<event>`, in place of a bare tag, and `UiErrorHandler` types `operation` as `UiOperation`. An app's `Operation` union includes `UiOperation` in place of the tags it retyped:

  ```diff
  + import type { UiOperation } from "@byarcadia-app/ui";
  +
    export type Operation =
      | "person.create"
  -   | "light"
  -   | "medium"
  -   | "heavy"
  -   | "success"
  -   | "warning"
  -   | "error"
  -   | "selection"
  -   | "load"
  -   | "reduceMotion"
  -   | "reduceTransparency";
  +   | UiOperation;
  ```

  | was                   | is                                                               |
  | --------------------- | ---------------------------------------------------------------- |
  | `light` … `selection` | `ui.haptics.light` … `ui.haptics.selection` (`HapticsOperation`) |
  | `load`                | `ui.acknowledgements.load`                                       |
  | `reduceMotion`        | `ui.reduceMotion.read`                                           |
  | `reduceTransparency`  | `ui.reduceTransparency.read`                                     |
  | `titleArrivedChange`  | `ui.scrollHeader.titleArrivedChange`                             |
  | `unavailable`         | `ui.openMail.unavailable`                                        |
  | `openOutside`         | `ui.openOutside.open`                                            |

  A Sentry search or alert on an old tag moves to the new one.

  **Breaking:** `react-native-gesture-handler` `^2.28.0 || ^3.0.0` is a new peer, which `UiProviders` imports at the Package's entry. HeroUI Native already lists it as its own peer, so an app on HeroUI installs it.

  Add `UiProviders`, the providers of the app's root in one: the gesture root, `ReduceMotionBridge`, `KeyboardProvider`, `HeroUINativeProvider`, with its animations off under Reduce Motion and the app's `toastPlacement`, and `UiProvider`. Add `UndoToast` and `UNDO_MS`, a HeroUI toast with one action whose action drops under the label at the accessibility sizes. Add `usePaletteColor` and `usePaletteColors`, which read theme tokens as strings for a native prop. Add the Settings sections `HelpSection` (Rate, Share and Contact support), `AppFooter` (the version line and the maker) and `UsageSwitch` (the "Share anonymous usage" switch), each with the app's words, addresses, version source, analytics calls and stored value as props.

## 0.15.0

### Minor Changes

- 0abb3f8: The Acknowledgements rows take the app's chevron and pressed state. The list contents and their
  screens take `chevron`, a node that ends every row in place of HeroUI's chevron, and
  `classNames.row`, whose `active:` classes hold while a row is pressed. `SettingsRow` takes
  `classNames.row` too. An app that passes neither draws as before.

  ```tsx
  <AcknowledgementsContent
    chevron={<IconSymbol name="chevron.right" size={14} weight="semibold" color="muted" />}
    classNames={{ row: "active:opacity-60" }}
    {...props}
  />
  ```

## 0.14.0

### Minor Changes

- 499dca4: The Acknowledgements screens take `classNames`, one per part, each merged over ui's own with HeroUI's
  `cn`, so an app keeps its own look on them. `AcknowledgementsScreen` and
  `FeaturedAcknowledgementsScreen` take `title`, `card`, `separator`, `rowName` and `rowCredit`, and
  `AcknowledgementsScreen` also `cardTop` and `cardBottom` for the ends of its card. `LicenceScreen`
  takes `title`, `credit`, `licenceCard` and `licenceText`. `SettingsSheet` takes `classNames.title`,
  `SettingsSection` `classNames.card` and `classNames.separator`, `SettingsRow` `classNames.title` and
  `classNames.subtitle`, and `SettingsTitle` `className`. An app that passes none draws as before.
- f73dc50: `AcknowledgementsContent`, `FeaturedAcknowledgementsContent` and `LicenceContent` are the
  Acknowledgements screens without the sheet, for a frame of the app's own, such as a tab's push under
  the native header. Each scrolls itself and takes the scroll view's `onScroll`, `scrollEventThrottle`,
  `contentInsetAdjustmentBehavior`, `contentContainerClassName`, `contentContainerStyle`,
  `showsVerticalScrollIndicator` and `testID`. The app's title goes in the lists' `header`, and in
  `LicenceContent`'s `renderHeader(name)`. The screens draw as before.

## 0.13.0

### Minor Changes

- 18082e4: **Breaking:** `zod` ^4.0.0 is a new peer, which the Package imports at its entry: an app without it fails to bundle. Install it beside the Package.

  ```diff
  - pnpm add @byarcadia-app/ui
  + pnpm add @byarcadia-app/ui zod
  ```

  Add the Acknowledgements screens. `createAcknowledgements` takes the app's loader of `licences.json`, which `bascripts licences` writes, loads it once and parses it with `acknowledgementsSchema`; a failed load or parse goes to `onError` once, as `"load"`. `AcknowledgementsScreen` lists every work, `LicenceScreen` shows one work's text in paragraphs a long press copies, and `FeaturedAcknowledgementsScreen` puts the few works the app is built on in front of the full list. The app passes its words, its sheet's labels and its navigation.

## 0.12.0

### Minor Changes

- 1fa0fa1: `SettingsSheet` takes `keyboardBlock`, a ref on the block that holds a field, and keeps that block whole above the keyboard as `ScreenLayout` does. Without it the sheet lifts only the caret, so the foot of a bordered `Input` low on a sheet stays under the keyboard. A `scrolls: "child"` sheet takes none: its content is the scroll view.

### Patch Changes

- b48c578: The `byarcadia-app-app-setup` skill links the foundation ADRs behind the release-age excludes, the blocked `@sentry/cli` script and the migrations folder. The `ui` README and skill say that a button that opens a sheet calls `router.navigate`, never `router.push`, so a double tap opens one sheet.

## 0.11.0

### Minor Changes

- 96760b1: `SettingsRow` takes `variant="link"` for a row that acts in place, such as "Restore purchase": its title reads `text-link`, HeroUI's `--link` token, which the app's theme sets. `default` keeps `text-foreground`. `SettingsRowVariant` names the two values.

## 0.10.0

### Minor Changes

- 0b09d86: Adds `useIsAx()`, whether Dynamic Type is at an accessibility size (a font scale of 1.5 or more), `useStacked(values, isAx)`, whether a row's values take their stacked layout, and the spring helpers `springConfig`, `springStep` and `isAtRest` with the `Spring`, `SpringState` and `Stacked` types. A spring's `response` and `damping` each default to the 0.4 s spring that ends a gesture with no bounce. No peer changes.
- 031f20f: The Package draws the rows and the sheet of a settings screen, opens the help links behind it, and shows a crash screen, each with the app's words and addresses through props or parameters.

  - `SettingsSection`, `SettingsRow` and `SwitchRow` draw a settings screen's cards of HeroUI `ListGroup` rows. A `SwitchRow` is itself the switch: VoiceOver reads one switch, and a tap plays the selection haptic after `onToggle`.
  - `SettingsSheet` and `SettingsTitle` draw a screen of a page sheet, with the glass ×, an optional back chevron and the large title that arrives in the band; it takes `closeLabel`, `onClose` and `backLabel`. `SheetBand`, `useSheetTitle` and `useLargeTitle` build the header of a sheet of another kind, and `settingsContentClasses` dresses a content that is itself the scroll view.
  - `appVersion`, `reviewUrl`, `storeUrl`, `supportMailUrl`, `openMail` and `openOutside` take the app's `expo-application` module, its App Store id, its support address and its words.
  - `CrashScreen` stands in place of the app after a crash or a failed migration, reading no provider, with an optional `retry`.

## 0.9.3

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.9.2

### Patch Changes

- 63c1a8c: The Package skill is 500 lines or fewer. Its ScreenLayout, button, alert, haptics, colour scheme and accessibility sections live in `skills/byarcadia-app-ui/references/`, each behind one line in `SKILL.md` that says when to open it. A README link into a section of another skill file is plain text.
- c0a287c: The Package skill's description leads with its trigger. The colour scheme example adds its entry to the app's one storage registry in place of a second `createStorage`, the When to reach for it list states the target before the ban, and the `router.back()` rule is stated once.
- 3629a73: A `ScreenLayout` `sheet` pads each side by the part of the side inset that overlaps the sheet, so
  its content leaves the same gap to the status bar's edge as to the sheet's other edge. On iPhone
  Duo's outer display a page sheet at x 8–458 now pads its right side by 76 pt, not 68 pt plus its
  gutter from the wrong edge: React Native measured the sheet at the window's left edge, as its view
  tree knows nothing of where iOS presents it. The sheet's edges now come from its laid-out width,
  centred in the window as iOS presents it. Nothing changes where the window has no side inset.

## 0.9.1

### Patch Changes

- 14ef16f: `ScreenLayout` keeps every slot clear of the side safe-area insets, in every shape. On iPhone Duo
  the status bar and the Dynamic Island run down the trailing edge, so a control in a screen's top
  trailing corner, such as a flow header's Skip, a content gear or a sheet's Close, lay under the
  status bar. The header, the content, the footer and the FAB now take the left and right insets as a
  margin, so the shape's gutter and an app's gutter add to them. `pager`'s content stays edge to edge,
  and each `step` page takes the insets. A `sheet` measures its frame in the window and pads only by
  its own overlap with the insets. A `ScrollHeader`'s band and the footer's layers still run to the
  screen's edges. No export changes, so nothing breaks at compile time. An app that cleared the side
  insets on its own drops that code, or its slots stand in by the inset twice.

## 0.9.0

### Minor Changes

- 2d9b932: Every interactive component takes `testID` and forwards it to the native element an automation tool reads, the accessibility identifier on iOS. `BackHeader` takes `testID` and hands it to its `IconButton`, and `ScrollHeader` takes `titleTestID` for its title button. The README and the skill state the `<surface>.<element>` convention for the value, so a scenario selects by id, never by a translated label.

## 0.8.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the haptics and the color scheme live in `src/infra/haptics/` and `src/infra/color-scheme/`, and the root layout reads its labels from `@/localization`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.8.0

### Minor Changes

- 5644161: `ScrollHeader` takes an optional `titleArrivalOffset`: the scroll at which its title starts to arrive, such as the bottom edge of the screen's own large title, measured from the top of the content under the band. The title then arrives over the 56 pt after it, rising 8 pt, and takes a tap and reaches VoiceOver from 28 pt past it, so it comes in once the large title is under the band, as an iOS large title hands over to the inline one. The band's own fade takes no offset. A `titleArrivalOffset` that is negative, `NaN` or infinite throws `ScrollHeader's titleArrivalOffset is …` on the render that passes it.

  The change breaks no app: without `titleArrivalOffset` the title arrives from the first point of scroll. Three things reach an app without a line of its own. The title grows with Dynamic Type up to 1.3 times, as an iOS inline navigation title, so it keeps clear of the row's buttons at the largest sizes. As text the title is a heading, so the Headings rotor finds it while the screen hides its large title; as a button it stays a button. The `onTitleArrivedChange` a title came with hears `false` as that title is removed while it holds the large title, and `true` as a title returns past the threshold or a new `titleArrivalOffset` moves the threshold across the scroll, so a screen that drops its title for a while, such as during a search, knows who holds the large title.

## 0.7.0

### Minor Changes

- 30488f3: `UiProvider` takes an optional `pressFeedback`, `{ scale, duration, easing? }`: the press of `Button`, of the HeroUI fallbacks and `plain` variant of `IconButton` and `CapsuleButton`, and of `ScrollHeader`'s title, the same depth at every width. Liquid Glass keeps its native press, and without `pressFeedback` every pressable presses as HeroUI does. `ScrollHeader` takes `titleAccessibilityLabel` and `onTitleArrivedChange`. `ScreenLayout` takes `padding="sheet"`, whose header sits at the sheet's top edge; a floating header over `scrolls="child"`, whose child reads `useScreenScroll()` for its `onScroll` and the header's reserve; and `scrollRef` with `onContentSizeChange`, to open scrolled to a point.

  The change breaks no app: every prop, shape and hook is new, `scrolls` still takes a `boolean`, and each screen renders as on 0.6.0. Two things reach an app without a line of its own. A `ScrollHeader` title that takes a tap scales on press, with HeroUI's default 0.985 where the app sets no `pressFeedback`, where 0.6.0 gave it no press feedback. `ScreenPadding` gains `"sheet"`, so an app's own exhaustive `switch` or `Record<ScreenPadding, …>` over it takes the new member. A throw from `onTitleArrivedChange` reaches `UiProvider`'s `onError` as `"titleArrivedChange"`.

## 0.6.0

### Minor Changes

- f3cc32c: Add `ScrollHeader`, the header of a floating `ScreenLayout`. It has a blur band that fades in as content scrolls under it, a hairline at its foot, and a title that arrives with the band and may take a tap. A `plain` `IconButton` may stand on the band. `UiProvider` takes the app's `expo-blur` module as an optional `blur`, which only `ScrollHeader` reads. The Package declares `react-native-worklets` (`>=0.5.0`) a peer, which an app on Reanimated 4 already installs, so the change breaks no app.

## 0.5.0

### Minor Changes

- b09ae6e: `CapsuleButton` is a text button in a 36 pt capsule on iOS 26 Liquid Glass, for chrome that carries
  a word, such as a "Now" that brings a view back to the present. It takes the gates `IconButton`
  takes, both of expo-glass-effect's and Reduce Transparency, and is HeroUI's `Button` where glass
  cannot render. `default` is untinted glass behind a hairline with the label in the accent colour;
  `accent` tints the glass. A 4 pt `hitSlop` takes the tap target to 44 pt where the parent leaves
  room for it. anti-slop's `no-glass-view-outside-icon-button` names `CapsuleButton` in its message.
  Nothing breaks.

## 0.4.1

### Patch Changes

- 64059b6: `SymbolsModule` takes expo-symbols 58's module, so `symbols={Symbols}` with `import * as Symbols from "expo-symbols"` typechecks with no cast. `SymbolViewProps`' `weight` types its Android weight as expo-symbols' `AndroidSymbolWeight`, a `{ name, font }` font object, where it took a `string`. It breaks no app: no expo-symbols the Package supports, 58 on, types that weight as a `string`, so no real module fit the `string`.

## 0.4.0

### Minor Changes

- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

- 5b82050: **Breaking:** a throw from the app's code is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. In a release build an uncaught error ends the app, so a throwing `onError` now crashes where it ran on. `useGuardedWrite` shows its notice and settles its promise when the app's `onError` throws, and rethrows that error. A throw from the `onError` of `createHaptics` is rethrown the same way, in place of an unhandled promise rejection.

  A rejected read of Reduce Motion or Reduce Transparency keeps the last known value and reaches `UiProvider`'s `onError` as `"reduceMotion"` or `"reduceTransparency"`; called above `UiProvider`, or with no `onError`, it is dropped instead of surfacing as an unhandled rejection, and the hook still follows the setting's changes. An app whose `Operation` union types `onError` adds `"reduceMotion"` and `"reduceTransparency"`. The docs say the guard of `useGuardedWrite` is per hook instance, not per screen.

- b2fa031: **Breaking:** `ScreenLayout`'s `keyboardBlock` takes a `RefObject<ViewInstance | null>`. On React Native 0.88 `View` is a function component, so a ref to its host view is typed `ViewInstance`:

  ```diff
  - import type { View } from "react-native";
  - const block = useRef<View>(null);
  + import type { ViewInstance } from "react-native";
  + const block = useRef<ViewInstance>(null);
  ```

### Patch Changes

- 65a10df: `FirstRunGate` replaces once under StrictMode, and its docs state when the replace lands: with expo-router's effect-run queue, after the first commit. A `keyboardBlock` no longer squeezes its field when the keyboard falls before the block's `measureInWindow` answers.

## 0.3.0

### Minor Changes

- b3c5f6b: `ui` exports the guarded write, the native alerts and the first-run gate as Grateful Me runs them:

  - `useGuardedWrite(operation, notice)` allows one write in flight; a failure calls the app's `onError(cause, { operation })` and shows the notice.
  - `showNotice`, `showDestructiveConfirm` and `useAlerts` open the system's alerts, with button labels from `UiProvider`.
  - `FirstRunGate` is the index route that replaces on the app's first-run flag, and `createRedirectSystemPath` is the `redirectSystemPath` guard for `+native-intent.tsx`: before the first run a cold link goes to the gate and a warm one is dropped.
  - `goBackOrHome` and `useGoBackOrHome` go back, or replace with the home href when nothing is under the screen. `BackHeader` calls `goBackOrHome`.

  **Breaking:** `UiProvider` requires `labels`, the app's words for the alert buttons, and takes an optional `onError`.

  ```diff
  - <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router}>
  + <UiProvider
  +   haptics={haptics}
  +   glassEffect={GlassEffect}
  +   symbols={Symbols}
  +   router={router}
  +   labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
  +   onError={captureException}>
  ```

- 5e402ab: **Breaking:** `createHaptics` takes `onError` as `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of `{ feedback, cause }`. `operation` is the call whose haptic failed, such as `"light"`, exported as `HapticsOperation`, which replaces `HapticsError`.

  ```diff
  - onError: ({ cause }) => captureException(cause, { operation: "haptics" }),
  + onError: captureException,
  ```

- ab4e278: **Breaking:** `ui` holds haptics, the colour scheme and the accessibility settings as modules of its own, and the Packages `@byarcadia-app/haptics`, `@byarcadia-app/color-scheme` and `@byarcadia-app/accessibility` leave the repo. `ui` exports `createHaptics`, `createColorScheme`, `COLOR_SCHEMES`, `useReduceMotion`, `useReduceTransparency` and `ReduceMotionBridge`, and the app installs one Package for them. Each module carries only what an app uses:

  - `createHaptics` takes `HapticsModule` with no type parameter, and `ImpactStyles` and `NotificationTypes` are gone.
  - `createColorScheme` takes the `{ read, write }` pair itself, not `{ storage }`. `setColorScheme` comes from `useColorScheme()` alone, and `ColorSchemeConfig` and `ColorSchemeState` are gone.
  - `IconButton` takes no `glassEffectStyle`, `useGlass` or `withHaptics`: the glass is `regular`, it renders wherever glass can, and a press plays the size's haptic.
  - `BackHeader` takes its `accessibilityLabel` as a required prop, and `UiProvider` takes no `labels`. `UiLabels` and `GlassEffectStyle` are gone.

  ```diff
  - pnpm remove @byarcadia-app/haptics @byarcadia-app/color-scheme @byarcadia-app/accessibility

  - import { createHaptics } from "@byarcadia-app/haptics";
  + import { createHaptics } from "@byarcadia-app/ui";

  - import { createColorScheme } from "@byarcadia-app/color-scheme";
  + import { createColorScheme } from "@byarcadia-app/ui";

  - export const { applyStoredColorScheme, setColorScheme, useColorScheme } = createColorScheme({
  -   storage: { read, write },
  - });
  + export const { applyStoredColorScheme, useColorScheme } = createColorScheme({ read, write });
  + const { setColorScheme } = useColorScheme();

  - import { ReduceMotionBridge } from "@byarcadia-app/accessibility";
  + import { ReduceMotionBridge } from "@byarcadia-app/ui";

  - <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router} labels={{ goBack: "Go back" }}>
  + <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router}>

  - <BackHeader />
  + <BackHeader accessibilityLabel={t("goBack")} />

  - <IconButton icon="plus" accessibilityLabel="Add" useGlass={false} withHaptics={false} />
  + <IconButton icon="plus" accessibilityLabel="Add" />
  ```

- 4f4c7e7: **Breaking:** `createRedirectSystemPath` takes `gateHref`, the route that renders `FirstRunGate`, in place of `homeHref`. `FirstRunGate` keeps `homeHref`, the screen after the first run.

  ```diff
    export const redirectSystemPath = createRedirectSystemPath({
      isComplete: () => store.getBoolean("onboardingComplete") ?? false,
  -   homeHref: "/",
  +   gateHref: "/",
    });
  ```

### Patch Changes

- cb69286: `UiHref` types `params` as a `Record` in place of an index signature. The type is the same.

## 0.2.0

### Minor Changes

- 562ca0a: `ScreenLayout` is a screen's frame. It applies the safe-area insets of four screen shapes,
  `tabbed`, `standalone`, `pager` and `step`, so no screen computes an inset. A `footer` rides the
  keyboard, and the content fades into it while more scrolls below. A `keyboardBlock` keeps a field's
  block whole above the lifted footer, and `useKeyboardSqueeze` gives the points its field gives up.
  The scaffold takes a flow or a floating `header`, a `scrollOffset`, a `fab` and a `background`
  slot for the app's own glow or scene. `screenContentClasses(padding, { flowHeader, footer })`
  gives a child that is itself the scroll view, under `scrolls="child"`, the padding the scaffold
  puts on its own content: under a flow header it drops the top inset, which the header row takes,
  so a list below the header clears the status bar once. A floating header needs the scroll view
  the scaffold renders, so the props type refuses `headerMode="floating"` with `scrolls="child"`.
  The app installs `react-native-keyboard-controller` with `pnpm expo install` and renders
  `HeroUINativeProvider` inside its `KeyboardProvider`; `react-native-safe-area-context` is a peer too. The agent skill
  carries the README's ScreenLayout section.

## 0.1.0

### Minor Changes

- 2e6a214: `Button` is HeroUI's `Button`, its props untouched, with the provider's light haptic on each press,
  and `Button.Label` beside it; a disabled one plays none. `BackHeader` is the row above a standalone
  screen: a plain `chevron.left` `IconButton` labelled with the provider's `labels.goBack`, and a slot
  opposite it. Its press goes back when the router can and replaces to `fallbackHref`, `"/"` by
  default, when a deep link opened the screen alone; `onPress` replaces both. `side="end"` puts the
  button in the end corner with no slot. The agent skill carries both README sections.
- 400f4bb: First release. `UiProvider` takes the app's `Haptics`, its `expo-glass-effect` and `expo-symbols`
  modules, its expo-router `router` and its labels; a component rendered outside it throws.
  `IconButton` is an icon-only button on iOS 26 Liquid Glass, in the colour scheme Uniwind paints,
  and falls back to HeroUI's `Button` below iOS 26, on a beta without the glass API and under Reduce
  Transparency. It plays a light haptic at 44 pt and a medium one at 56 pt. `GlassChromeDisc` is the
  bare disc and `useLiquidGlass` says whether glass renders. `IconSymbol` tints an SF Symbol with a
  HeroUI theme colour. `@byarcadia-app/ui/styles` points Uniwind at the Package's build. The Package
  re-exports `@byarcadia-app/accessibility`, `@byarcadia-app/haptics` and
  `@byarcadia-app/color-scheme`, and ships an agent skill for Consumer Apps.
