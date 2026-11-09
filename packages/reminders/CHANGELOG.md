# @byarcadia-app/reminders

## 0.2.0

### Minor Changes

- 75289a4: Add `createTrialNotice` and `createNotificationTap`. `createTrialNotice({ notifications, idPrefix, reminderIdPrefix, href })` returns `applyTrialNotice({ trialEndsAt, isPermissionGranted, content })`, which schedules one notice a day before the trial ends (a time between 22:00 and 08:00 moves back to the latest 20:00 before it), one call at a time, under an id of its own, which it refuses to share with the reminders' cancel. `createNotificationTap({ notifications, href, isGateOpen, navigate, onTap })` returns a hook that counts a tap once per `identifier@date`, ignores a non-default action, never follows a `data.url` other than `href`, waits for the first-run gate, and clears the response before it navigates.

## 0.1.0

### Minor Changes

- de4db91: First release. `createReminders(config)` takes the app's expo-notifications module, an id prefix,
  a content callback and the app's storage. It returns three permission functions and a hook that
  reads the permission. `applyReminder` stores the person's rhythm and schedules it under the
  prefix, one call at a time, and `rescheduleStoredReminder` puts it back on launch. A daily rhythm
  is one daily trigger while every weekday's content is the same. `reminderSettingSchema` parses a
  stored rhythm. `rhythmCovers`, `withWeekday`, `reminderTimeToDate` and `reminderTimeFromDate` edit
  one.
