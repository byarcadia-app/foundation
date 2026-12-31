# ScreenLayout

Part of the `byarcadia-app-ui` skill. Read it to add a screen, a footer CTA, a page sheet, a scrolling or floating header, or keyboard handling.

## Contents

- [ScreenLayout](#screenlayout)
  - [The screen shapes](#the-screen-shapes)
  - [The side insets](#the-side-insets)
  - [Scrolling](#scrolling)
  - [EdgeFade](#edgefade)
  - [ScrollHeader](#scrollheader)
  - [Setup errors](#setup-errors)
- [The keyboard](#the-keyboard)
  - [Traps](#traps)

## ScreenLayout

`<ScreenLayout padding />` is a screen's frame: the safe-area insets of its shape, the keyboard, and
the slots around the content. A screen computes no inset of its own.

It draws no root view: its slots are the screen's own children, so the scroll view, its own or the
child's, stands first in the screen and a native large title collapses. It reads `UiProvider`, and
the app's `Stack` draws the screen's [background](#the-screen-background).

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
| `className`                 |          | on the scroll view, or on the content that does not scroll            |
| `contentContainerClassName` |          | merged over the content's classes                                     |
| `footerClassName`           |          | merged over the footer's gutter, never its inset                      |
| `testID`                    |          | on the scroll view, or on the content that does not scroll            |

`header`, `footer`, `fab` and `background` are props, never children: a child scrolls away with
the content. The content stacks its children 24 pt apart (`gap-6`).

### The screen background

The `Stack` owns the screen's background. `useScreenOptions()` returns its `screenOptions`: a
`contentStyle` with the theme's `--color-background`, live in light and dark.

```tsx
function Layout() {
  const screenOptions = useScreenOptions();
  return <Stack screenOptions={screenOptions} />;
}
```

A screen or a stack with a colour of its own, such as a sheet on `bg-overlay`, passes `className`.
It paints the scroll view, which ends at a footer's top edge, or the content that does not scroll.

### Native headers

Under a native header the scroll view takes `contentInsetAdjustmentBehavior="automatic"`, so iOS
insets it, and the scaffold adds no top inset and no bottom safe area to the content of a scroll
view. Elsewhere it takes `"never"` and the insets of the shape. The scaffold reads whether there is
a header from the `headerShownContext` of `UiProvider`, so the screen passes nothing:

```tsx
<Stack.Screen name="index" options={{ headerShown: true, headerLargeTitleEnabled: true }} />
```

The content of the scaffold's scroll view keeps its own height under a native header, so a screen
whose content fits stays still. Elsewhere the content fills the view, and a child can take
`flex-1` or `mt-auto`. Under a native header `contentContainerClassName="grow"` fills it too, and the
screen then scrolls by iOS's insets. A screen that must fill and stay still takes `scrolls={false}`,
under an opaque bar only: iOS insets no content there, so a transparent bar would cover its top.

On iOS 26 and later expo-router draws a bar transparent unless the screen's options set
`headerTransparent: false` or give the header a background colour, so `headerShown: true` alone is
no opaque bar.

A large title collapses only when the scroll view is the screen's first view, and only iOS can show
it: check from a cold launch, since Fast Refresh can remount a screen into a state that collapses.
A screen with a `background` or a flow `header` does not collapse a large title: each is drawn ahead
of the scroll view.

The native header is the screen's header: a `header` of the layout gets no inset under one and lies
behind a transparent bar, so a screen takes one or the other.

Under a native header, offsets start at the negative of iOS's top inset: `scrollOffset` reports
them, and `scrollRef` and `keyboardBlock` measure from the screen's top edge, under the header.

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

- Under a native header, the content takes no top inset. The bottom inset of a scroll view's content
  becomes `pb-24` for `tabbed`, none for `pager` and `pb-8` for the rest; under `scrolls={false}`
  the content keeps the shape's bottom inset.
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
  on the content's view, and under `scrolls="child"` in the `contentContainerStyle` of
  `useScreenScroll()`.
- What paints behind the slots runs to the screen's edges: the `background`, a `ScrollHeader`'s
  band, and the footer's fade and keyboard layer.
- A `sheet` takes only what the side insets cover of it, so an app writes no code for its sheets.
  Inside a page sheet the safe area is still the window's, so a page sheet on a wide window reads the
  window's 84 pt though it stands far from the status bar. The scaffold takes the sheet's size from
  the layout of a view that spans the screen; until then the sheet takes no inset.
  - iOS centres a sheet in the window, so each side is padded by how far the centred sheet runs
    under that side's inset: on iPhone Duo's outer display, a sheet at x 8–458 in a window 466 pt
    wide pads its right side by 76 pt. React Native's `measureInWindow` cannot place a sheet: it
    measures from its own view tree, which puts the sheet at the window's left edge.
  - The clock and the Dynamic Island of that display end 230 pt down the window, and a sheet that
    starts there or lower, such as a short form sheet, takes no side inset. Its top is reckoned as
    the window's height less the sheet's height and the bottom inset, or the keyboard while it is up,
    which lifts a fitted sheet. A device that insets both sides, such as an iPhone on its side, has
    no such column, and its sheets take their overlap whatever their height.
  - Only `padding="sheet"` does this: every other shape takes the window's insets, so a screen in a
    page sheet takes `sheet`.
- On a device with no side inset, such as an iPhone in portrait, no slot takes a margin.

### Scrolling

- `scrolls` defaults to `true`: the content scrolls in keyboard-controller's
  `KeyboardAwareScrollView`, which keeps a focused input above the keyboard.
- `scrolls={false}` suits a screen that must not move, such as a pager or a centred empty state.
  The content's insets land on a plain view.
- `scrolls="child"` suits content that is itself the scroll view, such as a list. The scaffold
  renders no scroll view and no view around the child, so the child spreads `useScreenScroll()` on
  its own, which carries what the scaffold puts on its scroll view.

`headerMode="floating"` lays the header over the content, which reserves the header's measured
height and passes under it as it scrolls. It suits content meant to run under the chrome. Its
header is a [`ScrollHeader`](#scrollheader), whose band backs a `plain` glyph, or a row of glass
buttons; a `plain` glyph never floats over content with no band behind it. `scrollOffset` takes the
content's offset, for a header of the app's own that reacts to it.

`useScreenScroll()`, called in the child of a `scrolls="child"` layout, returns:

| key                              | what the child scroll view does with it                                 |
| -------------------------------- | ----------------------------------------------------------------------- |
| `onScroll`                       | a Reanimated handler, so the child is an `Animated` list or scroll view |
| `onLayout`                       | returns the offset to rest as another scroll view mounts                |
| `contentContainerStyle`          | reserves a floating header's height and the side insets                 |
| `contentContainerClassName`      | the shape's padding and the layout's `contentContainerClassName`        |
| `contentInsetAdjustmentBehavior` | `"automatic"` under a native header, `"never"` elsewhere                |
| `style`                          | ends the scroll view at the footer's top edge                           |
| `className`, `testID`            | the layout's own, when it has them                                      |

`contentContainerStyle` is `undefined` with nothing to reserve, so a floating header's first frame
keeps the shape's top inset. A child that sets one of these keys itself merges its value in after
the spread, and one with its own `onLayout` calls both:

```tsx
<Animated.FlatList
  {...scroll}
  onLayout={(event) => {
    scroll.onLayout(event);
    measureList(event);
  }}
/>
```

A scroll view that takes another's place, such as a list after its Screen State, sends no
`onScroll`: its first layout returns the offset and `scrollOffset` to 0, but under a native header,
where iOS owns it. `useScreenScroll()` throws anywhere but in a `scrolls="child"` layout.

```tsx
function Licences() {
  const scroll = useScreenScroll();
  return <Animated.FlatList data={licences} renderItem={renderLicence} {...scroll} />;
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

### EdgeFade

`<EdgeFade edge="top" | "bottom" height={n} className? />` fades the content of a scroll view into
the background at one edge. The background is full at the edge and clear `height` points inwards.
It draws the Uniwind gradient from the `--background` token, so it follows light and dark with no
`react-native-svg`, and it takes no touch. It is absolutely positioned on its parent's edge, so the
parent is positioned; `className` merges after its own classes. `ScreenLayout`'s footer fade is one.

```tsx
<View className="flex-1">
  <Animated.ScrollView>{content}</Animated.ScrollView>
  <EdgeFade edge="bottom" height={32} />
</View>
```

### ScrollHeader

`<ScrollHeader title onTitlePress>` is the header of a floating `ScreenLayout`. It is a blur band
that fades in as content scrolls under it, with a hairline at its foot or, by `headerEdge`, a
[soft edge](providers.md#the-edge-of-the-headers), and a title that arrives with the band. Its children are the row: a `BackHeader`, or the screen's own buttons. A `plain`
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
| `headerEdge`              |         | `"hairline"` or `"soft"`; wins over `UiProvider`'s                   |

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
  ellipsis. Dynamic Type grows it up to 1.3 times, as far as an iOS inline navigation title. Its
  `semibold` is HeroUI's `font-semibold`, a weight on the active family, as HeroUI's own headings
  take it, so the title has the face the app's HeroUI text has. As a button its target is at least
  44 pt.
- The title keeps 60 pt from each edge, past a 44 pt button and 8 pt on either side. Where a view
  of the row reaches further in, such as a second trailing button, both sides keep 8 pt from it.
- The header reads the row as it renders, as the row resizes and as the title starts to arrive. A
  view holding views that comes within 8 pt of the row's middle, or has over 48 pt to spare around
  them, is layout. An empty view over 72 pt wide is a spacer. A text box that reaches the middle,
  such as a `flex-1` label, leaves the title no room.
- With `"hairline"` the band is expo-blur's `BlurView` at intensity 24, tinted with the scheme
  Uniwind paints: the SDK's default follows iOS. Its opacity fades; its intensity never animates, since an animated
  intensity redraws the blur every frame.
- Under Reduce Transparency the band is solid `bg-background`, live as the setting changes.
- The band reaches the top of the screen: it climbs out of the top inset the layout pads the header
  with. In a `sheet` the layout pads it with none, so the band starts at the sheet's top edge. It
  climbs out of the [side insets](#the-side-insets) too, so it runs to the screen's edges while the
  row stands clear of them.
- Over `scrolls="child"` the band reads the offset the child's `onScroll` feeds
  ([Scrolling](#scrolling)).
- The reveal distances, the title's font scale cap and the blur's intensity are fixed.
- It throws on a wrong setup ([Setup errors](#setup-errors)).

### Setup errors

`ScrollHeader` throws two errors on its first render: outside a floating `ScreenLayout` header,
`ScrollHeader is used outside a floating ScreenLayout header.`, and with no `blur` in `UiProvider`,
`ScrollHeader needs the app's expo-blur.` It throws a third on any render whose
`titleArrivalOffset` is negative, `NaN` or infinite, naming the value it got:
`ScrollHeader's titleArrivalOffset is -1. Pass the scroll at which the title starts to arrive: a
finite number of points, 0 or more.` `useScreenScroll` throws anywhere but in the child of a
`scrolls="child"` `ScreenLayout`: `useScreenScroll is used outside a ScreenLayout with
scrolls="child".` All four are errors for the developer, never shown to the person.

### The keyboard

- The footer rides the keyboard. While it is lifted its home-indicator inset collapses, so it sits
  right on the keyboard. It lifts only while the keyboard has a height: iPhone Duo folding makes iOS
  announce a keyboard of height 0, which lifts nothing.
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
