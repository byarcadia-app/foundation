# Days opened

Part of the `byarcadia-app-store-review` skill. Read it to pick the days a person must have opened the app on before an ask, and to wire their count.

## Days opened

`daysOpened` holds every ask until the person has opened the app on `count` distinct days: before the
first ask, and again after each one. The README's [Setup](../SKILL.md#setup) wires it.

- **`count`**: pass 2. The day of the install then never asks, and only a person who came back is
  asked. A higher count asks fewer people, since most leave in the first days.
- **`storage`** is `{ read, write }` over a list of `YYYY-MM-DD` keys, `[]` for none. The app keeps it
  as an entry of its storage registry, an array of strings.
- **`watchDaysOpened()`** counts today now and at every return to the foreground, and returns its
  unsubscribe. Call it once, in the root layout. `askForStoreReviewIfDue()` counts today too, so an
  app without the watch counts only the days that reach a moment to ask at.
- A day is the device's calendar day and counts once. The day of an ask and the days before it do not
  count towards the next one, and the list stops growing at `count`.
- The Package checks the days before `isEligible`, then the gap since the last ask.
