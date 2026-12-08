---
"@byarcadia-app/dates": minor
---

`durationLabel` takes a `"trimmed"` style that leaves out zero hours: `42 m` in en, `42 Min.` in de, `42 min` in pl. From an hour up it reads as `"written"`, `9 h 05 m`. `durationChangeLabel` takes a `"written"` style with the unit words of a `"written"` or `"trimmed"` duration, for a change shown beside one: `+3 m 25 s` in en, `+3 Min. 25 Sek.` in de, `+3 min 25 sek.` in pl. What the other styles return is unchanged. Nothing breaks.
