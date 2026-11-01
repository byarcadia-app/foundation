---
"@byarcadia-app/reminders": minor
---

First release. `createReminders(config)` takes the app's expo-notifications module, an id prefix,
a content callback and the app's storage. It returns three permission functions and a hook that
reads the permission. `applyReminder` stores the person's rhythm and schedules it under the
prefix, one call at a time, and `rescheduleStoredReminder` puts it back on launch. A daily rhythm
is one daily trigger while every weekday's content is the same. `reminderSettingSchema` parses a
stored rhythm. `rhythmCovers`, `withWeekday`, `reminderTimeToDate` and `reminderTimeFromDate` edit
one.
