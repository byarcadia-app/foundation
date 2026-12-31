---
"@byarcadia-app/ui": minor
---

`SettingsRow`, `SwitchRow`, `LanguageRow` and `UsageSwitch` take `testID`, on the pressable of the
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
