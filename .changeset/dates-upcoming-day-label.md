---
"@byarcadia-app/dates": minor
---

`upcomingDayLabel(language, date, labels, { timeZone?, now? })` names a day ahead the way `relativeDayLabel` names a day behind: today, tomorrow, then the day and month, with the year outside the current one. The days count, and the date reads, in the IANA time zone the app passes, or the device's when it passes none. `labels` holds the app's words, `{ today, tomorrow }`, and an optional `date` that wraps the date alone, for the preposition a language puts before it: `on December 3`. An earlier day reads as today.
