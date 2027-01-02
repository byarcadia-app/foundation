# Durations

Part of the `byarcadia-app-dates` skill. Read it to show or speak a span of time, or how much it changed.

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

| export                                           | `fr`                          | `es`                          | `nl`                        |
| ------------------------------------------------ | ----------------------------- | ----------------------------- | --------------------------- |
| `durationLabel(language, 33120)`                 | `9 h 12 min`                  | `9 h 12 min`                  | `9 uur 12 min`              |
| `durationLabel(language, 2520)`                  | `0 h 42 min`                  | `0 h 42 min`                  | `0 uur 42 min`              |
| `durationLabel(language, 2520, "trimmed")`       | `42 min`                      | `42 min`                      | `42 min`                    |
| `durationLabel(language, 2520, "short")`         | `0h 42min`                    | `0h 42min`                    | `0 u 42 m`                  |
| `durationLabel(language, 2520, "shortTrimmed")`  | `42min`                       | `42min`                       | `42 m`                      |
| `durationLabel(language, 33120, "spoken")`       | `9 heures 12 minutes`         | `9 horas 12 minutos`          | `9 uur 12 minuten`          |
| `durationChangeLabel(language, -165, "written")` | `−2 min 45 s`                 | `−2 min 45 s`                 | `−2 min 45 sec`             |
| `durationChangeLabel(language, -165, "long")`    | `−2 min 45 s`                 | `−2 min 45 s`                 | `−2 min 45 sec`             |
| `durationChangeLabel(language, -165, "short")`   | `−2min 45s`                   | `−2min 45s`                   | `−2 m 45 s`                 |
| `durationChangeLabel(language, -165, "spoken")`  | `moins 2 minutes 45 secondes` | `menos 2 minutos 45 segundos` | `min 2 minuten 45 seconden` |

A view that shows a duration and its change pairs the styles that share their unit words:

| `durationLabel`             | `durationChangeLabel` | `en`                    | `de`                                | `pl`                               |
| --------------------------- | --------------------- | ----------------------- | ----------------------------------- | ---------------------------------- |
| `"written"`, `"trimmed"`    | `"written"`           | `7 h 52 m`, `−1 m 30 s` | `7 Std. 52 Min.`, `−1 Min. 30 Sek.` | `7 godz. 52 min`, `−1 min 30 sek.` |
| `"short"`, `"shortTrimmed"` | `"short"`             | `7h 52m`, `−1m 30s`     | `7 h 52 min`, `−1 min 30 s`         | `7 h 52 min`, `−1 min 30 s`        |
| `"spoken"`                  | `"spoken"`            | in words                | in words                            | in words                           |

| `durationLabel`             | `durationChangeLabel` | `fr`                        | `es`                        | `nl`                            |
| --------------------------- | --------------------- | --------------------------- | --------------------------- | ------------------------------- |
| `"written"`, `"trimmed"`    | `"written"`           | `7 h 52 min`, `−1 min 30 s` | `7 h 52 min`, `−1 min 30 s` | `7 uur 52 min`, `−1 min 30 sec` |
| `"short"`, `"shortTrimmed"` | `"short"`             | `7h 52min`, `−1min 30s`     | `7h 52min`, `−1min 30s`     | `7 u 52 m`, `−1 m 30 s`         |
| `"spoken"`                  | `"spoken"`            | in words                    | in words                    | in words                        |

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
  space (U+00A0) joins each count to its unit, or no space at all in the short English, French and
  Spanish styles, `7h 52m`, `7h 52min`. `spoken` uses plain spaces.
- `spoken` names each unit in words, for a screen reader's `accessibilityLabel`, and leaves out a
  unit it does not count: `24 hours`, `minus 45 seconds`. It takes each language's plural forms:
  `1 minuta`, `2 minuty`, `5 minut`, `22 minuty`, `12 minut`. French reads a zero as singular,
  `0 minute`.
- `language` reads by its primary subtag, `pl-PL` as `pl`. A language other than en, de, pl, fr, es
  and nl reads in English.
