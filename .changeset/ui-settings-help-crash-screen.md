---
"@byarcadia-app/ui": minor
---

The Package draws the rows and the sheet of a settings screen, opens the help links behind it, and shows a crash screen, each with the app's words and addresses through props or parameters.

- `SettingsSection`, `SettingsRow` and `SwitchRow` draw a settings screen's cards of HeroUI `ListGroup` rows. A `SwitchRow` is itself the switch: VoiceOver reads one switch, and a tap plays the selection haptic after `onToggle`.
- `SettingsSheet` and `SettingsTitle` draw a screen of a page sheet, with the glass ×, an optional back chevron and the large title that arrives in the band; it takes `closeLabel`, `onClose` and `backLabel`. `SheetBand`, `useSheetTitle` and `useLargeTitle` build the header of a sheet of another kind, and `settingsContentClasses` dresses a content that is itself the scroll view.
- `appVersion`, `reviewUrl`, `storeUrl`, `supportMailUrl`, `openMail` and `openOutside` take the app's `expo-application` module, its App Store id, its support address and its words.
- `CrashScreen` stands in place of the app after a crash or a failed migration, reading no provider, with an optional `retry`.
