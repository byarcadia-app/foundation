---
"@byarcadia-app/ui": minor
---

**Breaking:** `useScreenScroll()` returns `onLayout` too, so a child scroll view with an `onLayout`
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
