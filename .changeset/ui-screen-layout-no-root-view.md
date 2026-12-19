---
"@byarcadia-app/ui": minor
---

**Breaking:** `ScreenLayout` draws no root view, so a native large title collapses, and the app's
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
