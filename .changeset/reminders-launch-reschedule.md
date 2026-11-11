---
"@byarcadia-app/reminders": minor
---

A launch reschedule never brings back a rhythm the person just replaced. `rescheduleStoredReminder` reads the stored rhythm and the permission inside its own queued step, so it sees every `applyReminder` queued before it: "not now" applied while the launch waits on iOS stays stored with nothing scheduled, and `applyReminder(B)` then `rescheduleStoredReminder()` in one tick leaves `B`.

`createReminders` and `createNotificationTap` take an optional `onError(cause, { operation })` for what no caller awaits: `useReminderPermission`'s read on mount and on a return to the foreground reports as `"readPermission"`, and a throwing `onTap` reports as `"tap"` and no longer stops the tap from opening `href`. Without `onError`, or when it throws, a later task rethrows the error. A promise the app holds from `applyReminder` or `rescheduleStoredReminder` still rejects to the app and never reaches `onError`. The Package exports `RemindersOnError` and `RemindersOperation`.
