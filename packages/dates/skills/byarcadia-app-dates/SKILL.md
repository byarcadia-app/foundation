---
name: byarcadia-app-dates
description: Set up, use and upgrade @byarcadia-app/dates, calendar days, weeks and months in the device's time zone and their labels in the app's language, for a byArcadia Expo Router app. Days count from local midnight, labels come from Intl.DateTimeFormat in i18next's active language, and relativeDayLabel reads a recent day as today, yesterday or its weekday in the app's words. Use when the app compares two dates by day or month, starts a week, shifts a month, shows a date or a month on screen, carries a month in a route, or bumps @byarcadia-app/dates to a version with breaking changes.
---

# @byarcadia-app/dates

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/dates`. Its README sections below are copied from that version's
README.

## When to reach for it

- Two moments compared by calendar day or month, not by 24 hours.
- A date or a month shown on screen in the language the app shows, not the phone's.
- A list of entries that reads a recent day as today, yesterday or its weekday.
- A month carried in a route or a key as `YYYY-MM`.

Call `Intl.DateTimeFormat` directly for a time of day or a format the labels below do not cover,
with the same `i18n.language`. A date in a time zone other than the device's is out of the
Package's reach.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/dates`, `i18next` and `react-i18next`;
   - the app's own date helpers: each `toLocaleDateString`, `Intl.DateTimeFormat`,
     `toDateString()` comparison, and each `86_400_000` or `24 * 60 * 60 * 1000`;
   - the app's translation bundles, for words for today and yesterday.
2. Install with pnpm, as the Setup section below shows.
3. Before showing `relativeDayLabel`, add the words for today and yesterday to each language's
   bundle, and ask the owner for the copy.
4. Replace each hand-written helper with its function below: a comparison by `toDateString()` or by
   24 hours with `isSameDay`, a hand-built label with the label that reads the same. Pass
   `i18n.language` as `language`.
5. Run the app's type check and tests, then the app. A test that expects a label holds Node's text,
   which can read slightly differently from a device's.

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#calendar -->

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

<!-- /README.md#calendar -->

<!-- README.md#labels -->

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

<!-- /README.md#labels -->

<!-- README.md#relativedaylabel -->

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

<!-- /README.md#relativedaylabel -->

<!-- README.md#month-segment -->

## Month segment

`monthSegment(date)` writes the month as `YYYY-MM`, such as `2026-11`, for a route segment or a key.
`monthOfSegment(segment)` reads one back as the month's first day at midnight, and returns `null`
for anything else, such as `2026-13`, `2026-1` or `2026-11-01`. A route reads a malformed param as
no month, and never as a month JavaScript rolls over.

<!-- /README.md#month-segment -->

<!-- README.md#errors -->

## Errors

The Package reports nothing and shows nothing.

- `monthOfSegment` returns `null` for a segment it cannot read. A route that takes a month handles
  it, such as by redirecting to the current month.
- A label of an invalid `Date`, such as `new Date("")`, throws a `RangeError`, as ECMA-402
  specifies for `Intl.DateTimeFormat`, and so does a malformed language tag. `monthSegment` of an
  invalid `Date` returns `NaN-NaN`. Check a date the app parses before it passes one in.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/dates/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/dates@<version>`. While the Package is 0.x,
   each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
