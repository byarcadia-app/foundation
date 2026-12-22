---
"@byarcadia-app/dates": minor
---

`relativeDayLabel` takes `{ now?, weekdayCase?, laterDay? }` in place of `now`, and still takes a
`Date` there. `weekdayCase: "intl"` keeps the weekday as `Intl` names it, such as `wtorek` in
Polish, and `laterDay: "date"` reads a day after `now` as its date. Without them the labels stay the
same. The new type is `RelativeDayLabelOptions`.
