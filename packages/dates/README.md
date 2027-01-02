# @byarcadia-app/dates

Calendar days, weeks and months for Expo apps, in the device's time zone, and their labels in the
app's language. Days count from local midnight, so a change to or from daylight saving time moves no
date. The date and time labels come from `Intl.DateTimeFormat` in the language the app passes, and
`relativeDayLabel` reads a recent day as today, yesterday or its weekday in the app's own words.
`upcomingDayLabel` reads a day ahead as today, tomorrow or its date, in a time zone the app chooses.
`timeLabel` reads the clock of an instant in any IANA time zone, and `durationLabel` and
`durationChangeLabel` write a span of seconds and its change in en, de, pl, fr, es and nl.
`useNow`, from the `@byarcadia-app/dates/react` entry, is the present, renewed each minute and at
each return to the foreground.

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
`Intl.PluralRules` and no `Intl.DurationFormat`, so the Package holds the unit words of en, de, pl,
fr, es and nl, and the Polish and French plural rules, itself.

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

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `isSameDay` | Tells whether two dates share a day. | [calendar] |
| `isSameMonth` | Tells whether two dates share a month. | [calendar] |
| `startOfWeek` | Returns the Monday that opens a week. | [calendar] |
| `shiftMonth` | Returns the first day of another month. | [calendar] |
| `sameDayMonthsBefore` | Returns the same day months back. | [calendar] |
| `DAY_MS` | Holds a day as milliseconds. | [calendar] |
| `monthSegment` | Writes a month as `YYYY-MM`. | [calendar] |
| `monthOfSegment` | Reads a `YYYY-MM` segment back. | [calendar] |
| `daySegment` | Writes a day as `YYYY-MM-DD`. | [calendar] |
| `dayOfSegment` | Reads a `YYYY-MM-DD` segment back. | [calendar] |
| `fullDateLabel` | Names the weekday, day and month. | [labels] |
| `dayMonthLabel` | Names the day and month. | [labels] |
| `dayMonthYearLabel` | Names the day, month and year. | [labels] |
| `weekdayDayMonthYearLabel` | Names a date with its short weekday. | [labels] |
| `monthLabel` | Names a month, with the year when it differs. | [labels] |
| `monthYearLabel` | Names a month and its year. | [labels] |
| `shortDayMonthLabel` | Writes the day and short month. | [labels] |
| `birthdayLabel` | Writes a birthday, free of time zones. | [labels] |
| `sentenceCase` | Capitalises a label's first letter. | [labels] |
| `relativeDayLabel` | Says how long ago a day was. | [labels] |
| `upcomingDayLabel` | Says when a day ahead comes. | [labels] |
| `timeLabel` | Reads the clock of an instant in a time zone. | [time] |
| `deviceHourCycle` | Reads the device's hour cycle. | [time] |
| `useNow` | Gives the present, renewed each minute, from the `./react` entry. | [time] |
| `durationLabel` | Writes a span of seconds. | [duration] |
| `durationChangeLabel` | Writes how much a span changed. | [duration] |

[calendar]: skills/byarcadia-app-dates/references/calendar.md
[labels]: skills/byarcadia-app-dates/references/date-labels.md
[time]: skills/byarcadia-app-dates/references/time-of-day.md
[duration]: skills/byarcadia-app-dates/references/durations.md
[testing]: skills/byarcadia-app-dates/references/testing.md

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

The Package has no `./testing` entry: it calls no native module, so a test calls it as any function,
and only a test of `useNow` needs a stand-in for `AppState`. [Testing][testing] shows the setup.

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
