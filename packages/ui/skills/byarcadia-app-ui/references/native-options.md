# Native bar and form sheet options

Plain option objects; `ui` imports no router. The app spreads them into its own `options`.

```tsx
<Stack.Screen options={{ ...useBarOptions(), ...useBarMaterial(true), title }} />
<Stack.Screen name="date" options={useFormSheetOptions({ cornerRadius: 34 })} />
```

- `useBarOptions()`: back button `minimal`, title, large title and tint in `--color-foreground`.
- `useSearchBarOptions()`: `headerSearchBarOptions` with tint, text and hint colours from the theme.
  The app adds its own `placement` and callbacks.
- `useBarMaterial(isCovering)`: pass `true` for a screen whose content scrolls under the bar. The bar
  turns transparent, and takes a `systemChromeMaterial` blur below iOS 26 or under Reduce
  Transparency; under Liquid Glass the system draws the bar, so no blur. `barMaterial(isCovering,
  isGlass)` is the same without a hook; `isGlass` is required.
- `useFormSheetOptions({ cornerRadius? })`: `formSheet`, `fitToContents`, a grabber, and the
  `--color-overlay` background. The corner radius, the title and the toolbar stay the app's.
