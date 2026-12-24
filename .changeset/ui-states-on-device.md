---
"@byarcadia-app/ui": minor
---

**Breaking:** a `ScreenLayout` with `scrolls={false}` under a native header adds no top inset. The inset left an empty band under an opaque bar. Under a transparent bar, which is what iOS 26 draws by default, such a screen starts at the screen's top edge, so make its bar opaque or leave `scrolls` at its default.

```diff
  <Stack.Screen
-   options={{ headerShown: true }}
+   options={{ headerShown: true, headerTransparent: false }}
  />
```

Also fixed, and breaking nothing:

- At the accessibility text sizes `Button` grows with its label, which HeroUI's fixed height cuts off. A height class shorter than HeroUI's own stops at HeroUI's there.
- `@byarcadia-app/ui/styles` centres the lines of every button label.
- `ScreenState.Title` grows as an iOS `title2` does, so iOS breaks fewer long words at the accessibility text sizes.
