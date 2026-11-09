---
"@byarcadia-app/reminders": minor
---

Add `createTrialNotice` and `createNotificationTap`. `createTrialNotice({ notifications, idPrefix, reminderIdPrefix, href })` returns `applyTrialNotice({ trialEndsAt, isPermissionGranted, content })`, which schedules one notice a day before the trial ends (a time between 22:00 and 08:00 moves back to the latest 20:00 before it), one call at a time, under an id of its own, which it refuses to share with the reminders' cancel. `createNotificationTap({ notifications, href, isGateOpen, navigate, onTap })` returns a hook that counts a tap once per `identifier@date`, ignores a non-default action, never follows a `data.url` other than `href`, waits for the first-run gate, and clears the response before it navigates.
