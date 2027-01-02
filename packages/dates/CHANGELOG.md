# @byarcadia-app/dates

## 0.13.0

### Minor Changes

- e626ada: `durationLabel` and `durationChangeLabel` write and speak French, Spanish and Dutch, with CLDR's unit
  words, in place of English: `9 h 12 min` in `fr` and `es`, `9 uur 12 min` in `nl`. A short duration
  is unspaced in `fr` and `es`, `7h 52min`, and spaced in `nl`, `7 u 52 m`. French reads a zero as
  singular, `0 minute`.

  Not breaking: no signature changes, and the labels of `en`, `de` and `pl` stay the same. An app in
  `fr`, `es` or `nl` shows new text.

## 0.12.0

### Minor Changes

- df28f24: `relativeDayLabel` takes `{ now?, weekdayCase?, laterDay? }` in place of `now`, and still takes a
  `Date` there. `weekdayCase: "intl"` keeps the weekday as `Intl` names it, such as `wtorek` in
  Polish, and `laterDay: "date"` reads a day after `now` as its date. Without them the labels stay the
  same. The new type is `RelativeDayLabelOptions`.

## 0.11.1

### Patch Changes

- 8980a15: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-dates/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.11.0

### Minor Changes

- d1080f8: Add `shortDayMonthLabel` and `birthdayLabel`. `shortDayMonthLabel` writes the day and the short month, with the year outside the current one or never. `birthdayLabel` writes a birthday of a month, a day and an optional year in UTC, so no time zone moves the day.

## 0.10.0

### Minor Changes

- 8f2b3a6: **Breaking:** `useNow` comes from its own entry, `@byarcadia-app/dates/react`. `@byarcadia-app/dates` keeps every other export and loads neither `react` nor `react-native`, so a vitest run on Node imports it with no `react-native` stand-in. `useNow` leaves the root entry with no `@deprecated` minor before it: a deprecated root export would keep `react-native` in the entry the pure functions load.

  ```diff
  - import { timeLabel, useNow } from "@byarcadia-app/dates";
  + import { timeLabel } from "@byarcadia-app/dates";
  + import { useNow } from "@byarcadia-app/dates/react";
  ```

  A test config that aliases `react-native` to a stand-in and inlines `@byarcadia-app/dates` with `server.deps.inline` for the pure functions alone drops both. A test that renders `useNow` keeps the stand-in.

## 0.9.0

### Minor Changes

- 4be7331: Adds `useNow(): Date`, the present renewed at the turn of each minute and at every return to the foreground, with its one timer and its one `AppState` listener removed on unmount. The Package gains two peers for it, `react` (^19) and `react-native` (>=0.88), which an Expo app already has, so no app changes to take it.

## 0.8.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.8.0

### Minor Changes

- 7915c52: Add `daySegment` and `dayOfSegment`: write the device's calendar day as `YYYY-MM-DD` for a route segment or a key, and read one back as that day at local midnight, or `null` for anything else, such as `2026-02-30`.

## 0.7.2

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The Hermes link points to `facebook/hermes`, as the other Packages' do.

## 0.7.1

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.7.0

### Minor Changes

- ab3b320: `durationLabel` takes two styles in the unit words of a `"short"` change, for a duration shown beside one where there is little room. `"short"` keeps the hours: `7h 52m` and `0h 42m` in en, `7 h 52 min` and `0 h 42 min` in de and pl. `"shortTrimmed"` leaves out zero hours: `42m` in en, `42 min` in de and pl. What the other styles return is unchanged. Nothing breaks.

## 0.6.0

### Minor Changes

- 9d4e36c: `durationLabel` takes a `"trimmed"` style that leaves out zero hours: `42 m` in en, `42 Min.` in de, `42 min` in pl. From an hour up it reads as `"written"`, `9 h 05 m`. `durationChangeLabel` takes a `"written"` style with the unit words of a `"written"` or `"trimmed"` duration, for a change shown beside one: `+3 m 25 s` in en, `+3 Min. 25 Sek.` in de, `+3 min 25 sek.` in pl. What the other styles return is unchanged. Nothing breaks.

## 0.5.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the entry date component lives in the module that owns it, `src/modules/entries/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.5.0

### Minor Changes

- 9fb478a: `upcomingDayLabel(language, date, labels, { timeZone?, now? })` names a day ahead the way `relativeDayLabel` names a day behind: today, tomorrow, then the day and month, with the year outside the current one. The days count, and the date reads, in the IANA time zone the app passes, or the device's when it passes none. `labels` holds the app's words, `{ today, tomorrow }`, and an optional `date` that wraps the date alone, for the preposition a language puts before it: `on December 3`. An earlier day reads as today.

## 0.4.0

### Minor Changes

- 20acd5c: Export `deviceHourCycle()`, the phone's hour cycle as `timeLabel` resolves it, `"h12"` or `"h23"`, so an app can hand the same clock to a widget that cannot import the Package.

## 0.3.0

### Minor Changes

- f19a194: `weekdayDayMonthYearLabel(language, date)` names a day with its short weekday, day, month and year:
  `Mon, June 21, 2027` in en, `Mo., 21. Juni 2027` in de, `pon., 21 czerwca 2027` in pl. The language
  sets the order, so `en-GB` reads `Mon, 21 June 2027`. Nothing breaks.

### Patch Changes

- 1b782d7: `durationLabel` and `durationChangeLabel` join each count to its unit with a no-break space
  (U+00A0) in the `written`, `long` and `short` styles, so a line wraps between the parts, after
  `1 h`, and never between a count and its unit. The `spoken` style is unchanged.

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
