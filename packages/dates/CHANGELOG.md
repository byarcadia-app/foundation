# @byarcadia-app/dates

## 0.2.0

### Minor Changes

- 2910843: `timeLabel` reads the wall clock of an instant in an IANA time zone, rounded to the nearest minute,
  on the hour cycle the device's locale resolves through `Intl` unless the app passes `hour12`.
  `durationLabel` writes a span of seconds as hours and minutes, `9 h 12 m`, and
  `durationChangeLabel` writes its signed change, long `−2 min 45 s` or short `−2m 45s`. The two
  duration labels read in en, de and pl, and their `"spoken"` style names each unit in words with its
  plural forms, for a screen reader. Nothing breaks.

## 0.1.0

### Minor Changes

- cbf2693: First release. `isSameDay`, `isSameMonth`, `startOfWeek`, `shiftMonth` and `sameDayMonthsBefore`
  work on calendar days in the device's time zone, counting from local midnight. `fullDateLabel`,
  `dayMonthLabel`, `dayMonthYearLabel`, `monthLabel` and `monthYearLabel` name a date or a month
  through `Intl.DateTimeFormat` in the language the app passes, and `sentenceCase` capitalises one.
  `relativeDayLabel` reads a recent day as today, yesterday or its weekday, in the app's own words.
  `monthSegment` and `monthOfSegment` write and read a month as `YYYY-MM`. The Package ships an agent
  skill for Consumer Apps.
