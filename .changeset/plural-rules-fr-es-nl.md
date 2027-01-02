---
"@byarcadia-app/i18n": minor
---

The Package ships `frenchPluralRule`, `spanishPluralRule` and `dutchPluralRule`, so an app in one of
these languages writes no rule of its own. A French or Spanish bundle holds `_one`, `_many` and
`_other` for each plural key, where `_many` is for a whole number of millions; a Dutch bundle holds
`_one` and `_other`. Nothing breaks: the English and Polish rules count as before.
