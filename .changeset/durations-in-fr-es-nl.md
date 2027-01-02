---
"@byarcadia-app/dates": minor
---

`durationLabel` and `durationChangeLabel` write and speak French, Spanish and Dutch, with CLDR's unit
words, in place of English: `9 h 12 min` in `fr` and `es`, `9 uur 12 min` in `nl`. A short duration
is unspaced in `fr` and `es`, `7h 52min`, and spaced in `nl`, `7 u 52 m`. French reads a zero as
singular, `0 minute`.

Not breaking: no signature changes, and the labels of `en`, `de` and `pl` stay the same. An app in
`fr`, `es` or `nl` shows new text.
