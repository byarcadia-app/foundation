# Days, weeks and months

Part of the `byarcadia-app-dates` skill. Read it to compare, start or shift days, weeks and months, or to carry a day or a month in a route or a key.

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
