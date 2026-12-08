---
"@byarcadia-app/dates": minor
---

`durationLabel` takes two styles in the unit words of a `"short"` change, for a duration shown beside one where there is little room. `"short"` keeps the hours: `7h 52m` and `0h 42m` in en, `7 h 52 min` and `0 h 42 min` in de and pl. `"shortTrimmed"` leaves out zero hours: `42m` in en, `42 min` in de and pl. What the other styles return is unchanged. Nothing breaks.
