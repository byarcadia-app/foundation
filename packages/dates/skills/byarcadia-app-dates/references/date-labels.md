# Date labels

Part of the `byarcadia-app-dates` skill. Read it to show a date, a month or a birthday, or to read a day as today, yesterday or tomorrow.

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

`relativeDayLabel(language, date, labels, options?)` says how long ago a day was, the way a list of
entries reads it:

| `date` falls on                    | label                                                  |
| ---------------------------------- | ------------------------------------------------------ |
| a day after that of `now`          | `labels.today`, or its date: `December 19`             |
| the day of `now`                   | `labels.today`                                         |
| the day before                     | `labels.yesterday`                                     |
| 2 to 6 days back                   | the weekday, capitalised: `Friday`, `Piątek`           |
| 7 days back or more, the same year | the day and the month: `October 25`, `25 października` |
| an earlier year                    | with the year: `December 20, 2025`, `20 grudnia 2025`  |

`options` is `{ now?, weekdayCase?, laterDay? }`, or `now` alone as a `Date`:

- `weekdayCase: "intl"` keeps the weekday as `Intl` names it, `piątek` in Polish and `Friday` in
  English, for a label inside a line, such as `piątek o 22:28`. `sentenceCase` capitalises it where
  it opens a header. The default, `"sentence"`, capitalises it.
- `laterDay: "date"` reads a day after `now` as its date, with the year when it differs from that of
  `now`, so a device clock moved back turns no entry into today. The default, `"today"`, reads it as
  `labels.today`.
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
