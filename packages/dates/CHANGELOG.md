# @byarcadia-app/dates

## 0.1.0

### Minor Changes

- cbf2693: First release. `isSameDay`, `isSameMonth`, `startOfWeek`, `shiftMonth` and `sameDayMonthsBefore`
  work on calendar days in the device's time zone, counting from local midnight. `fullDateLabel`,
  `dayMonthLabel`, `dayMonthYearLabel`, `monthLabel` and `monthYearLabel` name a date or a month
  through `Intl.DateTimeFormat` in the language the app passes, and `sentenceCase` capitalises one.
  `relativeDayLabel` reads a recent day as today, yesterday or its weekday, in the app's own words.
  `monthSegment` and `monthOfSegment` write and read a month as `YYYY-MM`. The Package ships an agent
  skill for Consumer Apps.
