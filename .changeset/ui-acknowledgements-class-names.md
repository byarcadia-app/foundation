---
"@byarcadia-app/ui": minor
---

The Acknowledgements screens take `classNames`, one per part, each merged over ui's own with HeroUI's
`cn`, so an app keeps its own look on them. `AcknowledgementsScreen` and
`FeaturedAcknowledgementsScreen` take `title`, `card`, `separator`, `rowName` and `rowCredit`, and
`AcknowledgementsScreen` also `cardTop` and `cardBottom` for the ends of its card. `LicenceScreen`
takes `title`, `credit`, `licenceCard` and `licenceText`. `SettingsSheet` takes `classNames.title`,
`SettingsSection` `classNames.card` and `classNames.separator`, `SettingsRow` `classNames.title` and
`classNames.subtitle`, and `SettingsTitle` `className`. An app that passes none draws as before.
