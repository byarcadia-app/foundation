---
"@byarcadia-app/reminders": minor
---

`createReminders` returns `applyDatedReminders(reminders, isPermissionGranted)`, the one writer of a
window of dated reminders, each with its own `date` and `content`. Each call states the whole
window: it cancels every id under `<idPrefix>dated-`, then schedules one date trigger per reminder
still ahead, in date order, while the permission is granted. It schedules at most 64 less what the
Package already holds under `idPrefix`, drops the rest from the end, and resolves how many it
scheduled. It runs in the same queue as the rhythm and the trial notice, and no cancel of one
reaches the ids of another.

`Reminders` takes the SDK's content type, `Reminders<Content>`, for the entries of
`applyDatedReminders`. Without it, `Reminders` still names the same functions.
