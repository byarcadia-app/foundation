# @byarcadia-app/dates

Calendar days, weeks and months for Expo apps, in the device's time zone, and their labels in the
app's language. Days count from local midnight, so a change to or from daylight saving time moves no
date. The date and time labels come from `Intl.DateTimeFormat` in the language the app passes, and
`relativeDayLabel` reads a recent day as today, yesterday or its weekday in the app's own words.
`upcomingDayLabel` reads a day ahead as today, tomorrow or its date, in a time zone the app chooses.
`timeLabel` reads the clock of an instant in any IANA time zone, and `durationLabel` and
`durationChangeLabel` write a span of seconds and its change in en, de and pl. `useNow`, from the
`@byarcadia-app/dates/react` entry, is the present, renewed each minute and at each return to the
foreground.

## Install

```bash
pnpm add @byarcadia-app/dates
```

## Peers

The Package has no dependency, and two peers, for `useNow`: `react` (^19) and `react-native`
(>=0.88). Only the `@byarcadia-app/dates/react` entry loads them; `@byarcadia-app/dates` loads
neither, so a Node test of the app imports it with no stand-in. Hermes ships `Intl.DateTimeFormat` on Android and iOS,
with every option these labels pass, and formats through each platform's own locale data
([Hermes' Intl notes](https://github.com/facebook/hermes/blob/static_h/doc/IntlAPIs.md)). A label can
read slightly differently on Android, on iOS and on Node, where tests run. Hermes ships no
`Intl.PluralRules` and no `Intl.DurationFormat`, so the Package holds the unit words of en, de and
pl, and the Polish plural rule, itself.

## Setup

The app passes i18next's active language, and its own words for today and yesterday:

```tsx
// src/modules/entries/entry-date.tsx
import { relativeDayLabel } from "@byarcadia-app/dates";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

export function EntryDate({ date }: { date: Date }) {
  const { t, i18n } = useTranslation();

  return (
    <Text>
      {relativeDayLabel(i18n.language, date, {
        today: t("entry.today"),
        yesterday: t("entry.yesterday"),
      })}
    </Text>
  );
}
```

## Calendar

| export                              | returns                                                          |
| ----------------------------------- | ---------------------------------------------------------------- |
| `isSameDay(date, other)`            | whether both fall on one calendar day                            |
| `isSameMonth(date, other)`          | whether both fall in one month of one year                       |
| `startOfWeek(date)`                 | the Monday at midnight that opens the week of `date`             |
| `shiftMonth(date, months)`          | the first day of the month `months` away, at midnight            |
| `sameDayMonthsBefore(date, months)` | the same day of the month `months` back, at midnight             |
| `DAY_MS`                            | `86_400_000`, a day as a span of time, for a timer or a duration |

- Each function reads a date in the device's time zone, as `getDate()` does. A day runs from local
  midnight to the next, never 24 hours: 23:59 and 00:01 are a day apart, and a day that changes the
  clock lasts 23 or 25 hours and still counts as one.
- `DAY_MS` added to a date can land on the same calendar day across a change of offset. Step a day
  on the calendar with `setDate(date.getDate() + 1)`.
- The week opens on Monday in every language, and a Sunday closes it.
- `shiftMonth` keeps no day of the month: the 31st shifted by a month would skip a shorter month.
- `sameDayMonthsBefore` clamps to the last day of a shorter month: 31 March a month back is the last
  day of February, never 3 March.

## Labels

| export                                         | `en`                 | `pl`                     |
| ---------------------------------------------- | -------------------- | ------------------------ |
| `fullDateLabel(language, date)`                | `Sunday, November 1` | `niedziela, 1 listopada` |
| `dayMonthLabel(language, date)`                | `November 1`         | `1 listopada`            |
| `dayMonthYearLabel(language, date)`            | `November 1, 2026`   | `1 listopada 2026`       |
| `weekdayDayMonthYearLabel(language, date)`     | `Mon, June 21, 2027` | `pon., 21 czerwca 2027`  |
| `monthLabel(language, date, now?)`             | `November`           | `listopad`               |
| `monthYearLabel(language, date)`               | `November 2026`      | `listopad 2026`          |
| `shortDayMonthLabel(language, date, options?)` | `Nov 1`              | `1 lis`                  |
| `birthdayLabel(language, birthday)`            | `Mar 4`              | `4 mar`                  |

- `language` is i18next's active language, `i18n.language`, not the device's: an app shown in
  Polish on an English phone names its months in Polish.
- `weekdayDayMonthYearLabel` writes the short weekday and always the year, for a day picked away from
  today, and stands alone: a Polish weekday in it stays in the nominative. The language sets the
  order: `de` reads `Mo., 21. Juni 2027`, `en-GB` `Mon, 21 June 2027`.
- `monthLabel` adds the year outside the year of `now`, `November 2025`, so two months a year apart
  never read as one. `monthYearLabel` always adds it, for a label read away from the moment it was
  made, such as a shared image. `now` defaults to the time of the call.
- `Intl` names a Polish weekday or month in lower case. `sentenceCase(label, language)` capitalises
  the label's first letter by the language's rules, for a label that opens a line: `listopad`
  becomes `Listopad`, and in Turkish `i` becomes `İ`.
- `shortDayMonthLabel` writes the short month and adds the year outside the year of
  `options.now`, `Nov 1, 2025`. `options.year: "never"` leaves the year out, for a list that reads
  one season. `now` defaults to the time of the call.
- `birthdayLabel(language, { month, day, year? })` takes the month from 1 to 12 and reads the parts
  in UTC, so no time zone moves the day. With no `year` it reads against a leap year, so
  `{ month: 2, day: 29 }` is `Feb 29`; with one it adds it, `Mar 4, 1990`. A day the calendar
  lacks, such as 30 February, throws a `RangeError`.
- Polish declines a weekday after a preposition, and `Intl` names it only in the nominative. A
  sentence that puts a date after a preposition takes `dayMonthLabel`.

## relativeDayLabel

`relativeDayLabel(language, date, labels, now?)` says how long ago a day was, the way a list of
entries reads it:

| `date` falls on                    | label                                                  |
| ---------------------------------- | ------------------------------------------------------ |
| the day of `now`, or a later one   | `labels.today`                                         |
| the day before                     | `labels.yesterday`                                     |
| 2 to 6 days back                   | the weekday, capitalised: `Friday`, `Piątek`           |
| 7 days back or more, the same year | the day and the month: `October 25`, `25 października` |
| an earlier year                    | with the year: `December 20, 2025`, `20 grudnia 2025`  |

- `labels` holds the app's own words, `{ today, yesterday }`, translated: the Package imports no
  i18next.
- Days count from midnight, as on the calendar: an entry from 23:59 reads as yesterday a minute
  later.
- `now` defaults to the time of the call. A label rendered once does not move past midnight by
  itself.

## upcomingDayLabel

`upcomingDayLabel(language, date, labels, { timeZone?, now? })` says when a day ahead comes, the
way a schedule reads it, such as the next reminder:

| `date` falls on                     | label                                               |
| ----------------------------------- | --------------------------------------------------- |
| the day of `now`, or an earlier one | `labels.today`                                      |
| the day after                       | `labels.tomorrow`                                   |
| 2 days ahead or more, the same year | the day and the month: `December 3`, `3 grudnia`    |
| a later year                        | with the year: `January 2, 2027`, `2 stycznia 2027` |

- `labels` holds the app's own words, `{ today, tomorrow }`, translated. `labels.date`, when the
  app passes it, wraps the date alone, for the preposition a language puts before a date and not
  before today or tomorrow: `date: (date) => t("reminder.onDate", { date })` reads `on December 3`.
- `timeZone` is an IANA time zone, such as `Asia/Tokyo`. The days count from midnight in that zone,
  the date and the current year read in it, and the device's own zone plays no part: a person in
  Warsaw looking at a reminder for Tokyo sees Tokyo's today. Left out, the zone is the device's.
- A day that changes the clock in that zone lasts 23 or 25 hours and still counts as one.
- The label names no weekday: Polish declines one after a preposition, `w środę`, and `Intl` names
  it only in the nominative.
- The time of day stays in the app's own string, as a slot of its own, from `timeLabel` in the same
  zone:

```tsx
const day = upcomingDayLabel(
  i18n.language,
  next,
  {
    today: t("reminder.today"),
    tomorrow: t("reminder.tomorrow"),
    date: (date) => t("reminder.onDate", { date }),
  },
  { timeZone: place.timeZone },
);

t("reminder.next", { day, time: timeLabel(i18n.language, next, { timeZone: place.timeZone }) });
// "{{day}} at {{time}}": "tomorrow at 14:06", "on December 3 at 14:06"
```

- `now` defaults to the time of the call. A label rendered once does not move past midnight by
  itself.

## Time of day

`timeLabel(language, date, { timeZone, hour12? })` reads the wall clock of an instant in an IANA
time zone, rounded to the nearest minute:

| `date`, in `Europe/Warsaw` | `hour12: false` | `hour12: true` |
| -------------------------- | --------------- | -------------- |
| 06:46:29                   | `06:46`         | `6:46 AM`      |
| 06:46:30                   | `06:47`         | `6:47 AM`      |

- `timeZone` is the zone of the place the time belongs to, such as `Europe/Warsaw`. The device's
  own zone plays no part: a place abroad reads its own clock.
- A change of offset in that zone moves the label with the wall clock. When the clocks go forward,
  a time that rounds into the skipped hour reads after it: 01:59:30 reads `03:00`. When they go
  back, the repeated hour reads twice.
- `hour12` left out, the hour cycle is the one `Intl` resolves for the device's own locale, read
  from `resolvedOptions().hour12`, not the one of `language`: an English app on a device whose
  locale resolves a 24-hour clock reads `06:47`. An app that reads the setting another way passes
  it.
- A 24-hour time takes two digits for the hour, `06:47`, and midnight reads `00:00`. The words of a
  12-hour time, `AM` and `PM`, come from `Intl` in `language`.
- `deviceHourCycle()` returns the device hour cycle `timeLabel` reads when `hour12` is left out,
  `"h12"` or `"h23"`. An app hands it to a widget that runs its layout alone and cannot import the
  Package, so both format the same clock. An engine that reports no `hour12` reads as `"h23"`, where
  `timeLabel` follows its `language`.

## Durations

`durationLabel(language, seconds, style?)` writes a span of time in hours and minutes, rounded to
the nearest minute. `durationChangeLabel(language, seconds, style)` writes how much a span changed,
signed and rounded to the nearest second:

| export                                           | `en`                         | `de`                          | `pl`                       |
| ------------------------------------------------ | ---------------------------- | ----------------------------- | -------------------------- |
| `durationLabel(language, 33120)`                 | `9 h 12 m`                   | `9 Std. 12 Min.`              | `9 godz. 12 min`           |
| `durationLabel(language, 2520)`                  | `0 h 42 m`                   | `0 Std. 42 Min.`              | `0 godz. 42 min`           |
| `durationLabel(language, 2520, "trimmed")`       | `42 m`                       | `42 Min.`                     | `42 min`                   |
| `durationLabel(language, 2520, "short")`         | `0h 42m`                     | `0 h 42 min`                  | `0 h 42 min`               |
| `durationLabel(language, 2520, "shortTrimmed")`  | `42m`                        | `42 min`                      | `42 min`                   |
| `durationLabel(language, 33120, "spoken")`       | `9 hours 12 minutes`         | `9 Stunden 12 Minuten`        | `9 godzin 12 minut`        |
| `durationChangeLabel(language, -165, "written")` | `−2 m 45 s`                  | `−2 Min. 45 Sek.`             | `−2 min 45 sek.`           |
| `durationChangeLabel(language, -165, "long")`    | `−2 min 45 s`                | `−2 Min. 45 Sek.`             | `−2 min 45 sek.`           |
| `durationChangeLabel(language, -165, "short")`   | `−2m 45s`                    | `−2 min 45 s`                 | `−2 min 45 s`              |
| `durationChangeLabel(language, -165, "spoken")`  | `minus 2 minutes 45 seconds` | `minus 2 Minuten 45 Sekunden` | `minus 2 minuty 45 sekund` |

A view that shows a duration and its change pairs the styles that share their unit words:

| `durationLabel`             | `durationChangeLabel` | `en`                    | `de`                                | `pl`                               |
| --------------------------- | --------------------- | ----------------------- | ----------------------------------- | ---------------------------------- |
| `"written"`, `"trimmed"`    | `"written"`           | `7 h 52 m`, `−1 m 30 s` | `7 Std. 52 Min.`, `−1 Min. 30 Sek.` | `7 godz. 52 min`, `−1 min 30 sek.` |
| `"short"`, `"shortTrimmed"` | `"short"`             | `7h 52m`, `−1m 30s`     | `7 h 52 min`, `−1 min 30 s`         | `7 h 52 min`, `−1 min 30 s`        |
| `"spoken"`                  | `"spoken"`            | in words                | in words                            | in words                           |

The `written` pair suits a line with room, and the `short` pair one without, such as a table or a
widget. A `long` change suits a line with no duration on it: in en it writes `min`, where a duration
writes `m`.

- `durationLabel` in `written`, its default, and in `short` always shows the hours, and the minutes
  in two digits: `0 h 05 m`, `0h 05m`, `24 h 00 m`. They suit a column, where every row keeps both
  units.
- `durationLabel` in `trimmed` and in `shortTrimmed` leaves out zero hours, and the minutes then take
  no leading zero: `5 m`, `5m`, `0 m`. From an hour up they read as `written` and `short`. They suit
  a countdown, such as the light left today.
- `durationChangeLabel` leads with its largest unit, and each unit after it takes two digits:
  `−45 s`, `−2 min 05 s`, `+1 h 02 min 45 s`. A shorter span reads `−` (U+2212), a longer one `+`,
  and no change `0 s`, with no sign. A half second rounds away from zero.
- On screen a line wraps between the parts, after `1 h`, and never leaves a unit alone: a no-break
  space (U+00A0) joins each count to its unit, or no space at all in the short English styles,
  `7h 52m`. `spoken` uses plain spaces.
- `spoken` names each unit in words, for a screen reader's `accessibilityLabel`, and leaves out a
  unit it does not count: `24 hours`, `minus 45 seconds`. It takes each language's plural forms:
  `1 minuta`, `2 minuty`, `5 minut`, `22 minuty`, `12 minut`.
- `language` reads by its primary subtag, `pl-PL` as `pl`. A language other than en, de and pl
  reads in English.

## useNow

`useNow(): Date` is the present for a screen that shows the time of day or today's date. It comes
from its own entry, `@byarcadia-app/dates/react`, the one that loads `react` and `react-native`:

```tsx
// src/modules/today/today-clock.tsx
import { timeLabel } from "@byarcadia-app/dates";
import { useNow } from "@byarcadia-app/dates/react";
import { Text } from "react-native";

export function TodayClock({ language, timeZone }: { language: string; timeZone: string }) {
  const now = useNow();

  return <Text>{timeLabel(language, now, { timeZone })}</Text>;
}
```

- The first value is the present at mount. It is renewed at the turn of each minute, from
  a start mid-minute too: at `10:15:20` the next value comes at `10:16:00`, then every minute.
- It is renewed again at every return of the app to the foreground, and the timer realigns to the
  minute. A suspended app runs no timer, so a screen opened after hours away reads the time it
  returns at, not the one it left.
- It is renewed only on `active`: a move to the background leaves the value as it is.
- One timer and one `AppState` listener per mounted hook, both removed on unmount. A screen that
  does not need the clock never calls it.
- Each renewal is a new `Date`, so a render follows each minute even when the label it feeds reads
  the same.

## Month segment

`monthSegment(date)` writes the month as `YYYY-MM`, such as `2026-11`, for a route segment or a key.
`monthOfSegment(segment)` reads one back as the month's first day at midnight, and returns `null`
for anything else, such as `2026-13`, `2026-1` or `2026-11-01`. A route reads a malformed param as
no month, and never as a month JavaScript rolls over.

## Day segment

`daySegment(date)` writes the device's calendar day as `YYYY-MM-DD`, such as `2026-11-05`, for a
route segment or a key. `dayOfSegment(segment)` reads one back as that day at local midnight, and
returns `null` for anything else, such as `2026-13-01`, `2026-1-1` or `2026-11`, and for a day that
does not exist, such as `2026-02-30`.

## Errors

The Package reports nothing and shows nothing.

- `monthOfSegment` and `dayOfSegment` return `null` for a segment they cannot read. A route that takes a month handles
  it, such as by redirecting to the current month.
- A date or time label of an invalid `Date`, such as `new Date("")`, throws a `RangeError`, as
  ECMA-402 specifies for `Intl.DateTimeFormat`, and so does a malformed language tag. The duration
  labels read any language tag, a malformed one in English. `monthSegment` and
  `daySegment` of an invalid `Date` return `NaN-NaN` and `NaN-NaN-NaN`. Check a date the app parses before it passes one in.
- `timeLabel` and `upcomingDayLabel` throw a `RangeError` for a time zone `Intl` does not know,
  such as `Mars/Olympus`.
- `durationLabel` throws a `RangeError` for a negative or non-finite number of seconds, and
  `durationChangeLabel` for a non-finite one. Its message names the value.

## Testing

The Package has no `./testing` entry: it calls no native module, so a test calls it as any function.
`@byarcadia-app/dates` loads no `react-native`, so a vitest run on Node imports it as is, with no
stand-in and no `server.deps.inline`. A test of `useNow` imports `@byarcadia-app/dates/react`, which
loads `react-native`: it needs the app's stand-in for `AppState`, aliased in its vitest config, and
fake timers (`vi.useFakeTimers()`, `vi.setSystemTime`).
Pass a language and a `Date`, or a number of seconds; a date or time label can read slightly
differently on Node than on a device (see [Peers](#peers)). A test of `timeLabel` passes `hour12`, so the machine's locale does not decide the
hour cycle, and ICU writes the space before `AM` as a space or a narrow no-break space, by its
version.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent, `skills/byarcadia-app-dates/`,
beside `CHANGELOG.md`. It covers the setup in an Expo Router app, which function a date needs, and
the migration between versions, for the version installed. Link it into the app's `.agents/skills/`
and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/utils/dates.ts`. `relativeDayLabel` is its `postDateLabel`, and takes the app's translated
words where Grateful Me passes i18next's `t`. Grateful Me keeps its own copy.
`timeLabel`, `durationLabel` and `durationChangeLabel` are written here for the sun times of
Daylight Arc, the Source App
(`daylight-arc-app#61`,
[ADR 0013](../../docs/adr/0013-daylight-arc-is-the-source-app.md)).

## License

MIT
