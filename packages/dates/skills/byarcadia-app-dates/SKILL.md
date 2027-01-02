---
name: byarcadia-app-dates
description: "@byarcadia-app/dates: calendar days, weeks and months in the device's time zone, the time of day in any time zone, durations, and their labels in the app's language. Use when the app compares two dates by day or month, starts a week, shifts a month, shows a date, a month, a time of day or a duration on screen, re-reads the clock each minute, carries a month in a route, or bumps @byarcadia-app/dates to a version with breaking changes."
---

# @byarcadia-app/dates

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/dates`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- Two moments compared by calendar day or month, not by 24 hours.
- A date or a month shown on screen in the language the app shows, not the phone's.
- A list of entries that reads a recent day as today, yesterday or its weekday.
- A schedule, such as the next reminder, that reads a day ahead as today, tomorrow or its date, in
  the place's time zone.
- A month carried in a route or a key as `YYYY-MM`.
- A time of day of a place, in that place's time zone, rounded to the minute.
- A span of seconds, or its change, on screen or read by a screen reader.
- A screen that shows the time of day or today's date and has to re-read the clock each minute and
  when the app returns to the foreground: `useNow` from `@byarcadia-app/dates/react`, not a
  `setInterval` of its own.

Call `Intl.DateTimeFormat` directly for a format the labels below do not cover, with the same
`i18n.language`. The calendar functions read the device's time zone; only `timeLabel` and
`upcomingDayLabel` take another.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/dates`, `i18next` and `react-i18next`;
   - the app's own date helpers: each `toLocaleDateString`, `toLocaleTimeString`,
     `Intl.DateTimeFormat`, `toDateString()` comparison, each `86_400_000` or `24 * 60 * 60 * 1000`,
     and each hand-built `h`, `min` or `s` label;
   - the app's translation bundles, for words for today, yesterday and tomorrow.
2. Install with pnpm, as the Install section below shows.
3. Before showing `relativeDayLabel` or `upcomingDayLabel`, add the words it takes to each
   language's bundle, and ask the owner for the copy.
4. Replace each hand-written helper with its function below: a comparison by `toDateString()` or by
   24 hours with `isSameDay`, a hand-built label with the label that reads the same. Pass
   `i18n.language` as `language`, and a duration's `"spoken"` label as its `accessibilityLabel`.
5. Run the app's type check and tests, then the app. A test that expects a label holds Node's text,
   which can read slightly differently from a device's.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/dates
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

The Package has no dependency, and two peers, for `useNow`: `react` (^19) and `react-native`
(>=0.88). Only the `@byarcadia-app/dates/react` entry loads them; `@byarcadia-app/dates` loads
neither, so a Node test of the app imports it with no stand-in. Hermes ships `Intl.DateTimeFormat` on Android and iOS,
with every option these labels pass, and formats through each platform's own locale data
([Hermes' Intl notes](https://github.com/facebook/hermes/blob/static_h/doc/IntlAPIs.md)). A label can
read slightly differently on Android, on iOS and on Node, where tests run. Hermes ships no
`Intl.PluralRules` and no `Intl.DurationFormat`, so the Package holds the unit words of en, de, pl,
fr, es and nl, and the Polish and French plural rules, itself.

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

## Topic files

- [`references/calendar.md`](references/calendar.md): open it when the app compares, starts or shifts a day, a week or a month, or carries one in a route or a key.
- [`references/date-labels.md`](references/date-labels.md): open it when the app shows a date, a month or a birthday, or reads a day as today, yesterday or tomorrow.
- [`references/time-of-day.md`](references/time-of-day.md): open it when the app shows a time of day, hands the hour cycle to a widget, or re-reads the clock each minute.
- [`references/durations.md`](references/durations.md): open it when the app shows or speaks a duration or its change.
- [`references/testing.md`](references/testing.md): open it when the app tests code that calls the Package.

<!-- README.md#errors -->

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

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
