# Time of day and the clock

Part of the `byarcadia-app-dates` skill. Read it to show the time of day of a place, or to keep a screen's clock current.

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
