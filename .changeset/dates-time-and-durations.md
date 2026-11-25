---
"@byarcadia-app/dates": minor
---

`timeLabel` reads the wall clock of an instant in an IANA time zone, rounded to the nearest minute,
on the hour cycle the device's locale resolves through `Intl` unless the app passes `hour12`.
`durationLabel` writes a span of seconds as hours and minutes, `9 h 12 m`, and
`durationChangeLabel` writes its signed change, long `−2 min 45 s` or short `−2m 45s`. The two
duration labels read in en, de and pl, and their `"spoken"` style names each unit in words with its
plural forms, for a screen reader. Nothing breaks.
