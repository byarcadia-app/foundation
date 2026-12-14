---
"@byarcadia-app/ui": minor
---

The Acknowledgements rows take the app's chevron and pressed state. The list contents and their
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
