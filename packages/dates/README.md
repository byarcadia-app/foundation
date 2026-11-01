# @byarcadia-app/dates

Calendar days, weeks and months for Expo apps, in the device's time zone, and their labels in the
app's language. Days count from local midnight, so a change to or from daylight saving time moves no
date. The labels come from `Intl.DateTimeFormat` in the language the app passes, and
`relativeDayLabel` reads a recent day as today, yesterday or its weekday in the app's own words.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/utils/dates.ts`. `relativeDayLabel` is its `postDateLabel`, and takes the app's translated
words where Grateful Me passes i18next's `t`. Grateful Me keeps its own copy.

## Setup

```bash
pnpm add @byarcadia-app/dates
```

The app passes i18next's active language, and its own words for today and yesterday:

```tsx
// src/components/entry-date.tsx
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

The Package has no peer and no dependency. Hermes ships `Intl.DateTimeFormat` on Android and iOS,
with every option these labels pass, and formats through each platform's own locale data
([Hermes' Intl notes](https://github.com/meta/hermes/blob/static_h/doc/IntlAPIs.md)). A label can
read slightly differently on Android, on iOS and on Node, where tests run.

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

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

| export                              | `en`                 | `pl`                     |
| ----------------------------------- | -------------------- | ------------------------ |
| `fullDateLabel(language, date)`     | `Sunday, November 1` | `niedziela, 1 listopada` |
| `dayMonthLabel(language, date)`     | `November 1`         | `1 listopada`            |
| `dayMonthYearLabel(language, date)` | `November 1, 2026`   | `1 listopada 2026`       |
| `monthLabel(language, date, now?)`  | `November`           | `listopad`               |
| `monthYearLabel(language, date)`    | `November 2026`      | `listopad 2026`          |

- `language` is i18next's active language, `i18n.language`, not the device's: an app shown in
  Polish on an English phone names its months in Polish.
- `monthLabel` adds the year outside the year of `now`, `November 2025`, so two months a year apart
  never read as one. `monthYearLabel` always adds it, for a label read away from the moment it was
  made, such as a shared image. `now` defaults to the time of the call.
- `Intl` names a Polish weekday or month in lower case. `sentenceCase(label, language)` capitalises
  the label's first letter by the language's rules, for a label that opens a line: `listopad`
  becomes `Listopad`, and in Turkish `i` becomes `İ`.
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

## Month segment

`monthSegment(date)` writes the month as `YYYY-MM`, such as `2026-11`, for a route segment or a key.
`monthOfSegment(segment)` reads one back as the month's first day at midnight, and returns `null`
for anything else, such as `2026-13`, `2026-1` or `2026-11-01`. A route reads a malformed param as
no month, and never as a month JavaScript rolls over.

## Errors

The Package reports nothing and shows nothing.

- `monthOfSegment` returns `null` for a segment it cannot read. A route that takes a month handles
  it, such as by redirecting to the current month.
- A label of an invalid `Date`, such as `new Date("")`, throws a `RangeError`, as ECMA-402
  specifies for `Intl.DateTimeFormat`, and so does a malformed language tag. `monthSegment` of an
  invalid `Date` returns `NaN-NaN`. Check a date the app parses before it passes one in.

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent, `skills/byarcadia-app-dates/`,
beside `CHANGELOG.md`. It covers the setup in an Expo Router app, which function a date needs, and
the migration between versions, for the version installed. Link it into the app's `.agents/skills/`
and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
