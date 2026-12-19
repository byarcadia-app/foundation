# createReminders and the rhythm

Part of the `byarcadia-app-reminders` skill. Read it to create the reminders, or to build a screen that edits a rhythm.

## createReminders

| field           | type                                                |                                                                            |
| --------------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `notifications` | `ReminderNotifications`                             | the app's `import * as Notifications from "expo-notifications"`            |
| `idPrefix`      | `string`                                            | the app's one prefix; its ids: [Ids](dated-reminders.md#ids-and-the-queue) |
| `content`       | `(weekday) => content`                              | the rhythm's: what the notification on that weekday shows                  |
| `storage`       | `{ read: () => setting; write: (setting) => void }` | the rhythm's: where it lives; `null` is no rhythm                          |
| `trialNotice`   | `{ href: string }`                                  | optional; adds `applyTrialNotice`; `href` is where a tap lands             |
| `onError`       | `(cause, { operation }) => void`                    | optional; reports the reads nobody awaits                                  |

- `createReminders` throws on an empty `idPrefix`: every identifier starts with one, so a cancel
  would reach all of the app's notifications. A notification the app schedules itself takes a
  prefix of its own.
- `content` and `storage` come together or not at all. An app with only the dated window leaves
  both out, and its object has no `applyReminder` and no `rescheduleStoredReminder`; see
  [Dated reminders](dated-reminders.md#dated-reminders). Passing one without the other is a type error.
- `content` is typed as the SDK types it, and read each time a rhythm is scheduled, never cached.
  When what it returns depends on the app's state, apply the rhythm again once that state changes.
- `reminderSettingSchema` parses a stored rhythm, for the app's storage registry; its input type is
  `ReminderSetting` too. A value it rejects reads as the entry's default, so a corrupt store means
  no reminder rather than an error.

It returns:

| function                                      | what it does                                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `readReminderPermission()`                    | what iOS reports, `{ granted, canAskAgain }`; never shows the dialog                          |
| `hasReminderPermission()`                     | `granted` alone                                                                               |
| `requestReminderPermission()`                 | shows iOS's dialog while iOS can still ask, and resolves the answer                           |
| `applyReminder(setting, isPermissionGranted)` | only with a rhythm: stores it, cancels its reminders, and schedules it with the permission    |
| `rescheduleStoredReminder()`                  | only with a rhythm: schedules the stored one again, with the permission it reads, in its turn |
| `applyDatedReminders(compute)`                | the one writer of the dated window: computes it with the permission it reads, in its turn     |
| `applyTrialNotice(call)`                      | only with `trialNotice`: the one writer of the trial notice                                   |
| `useReminderPermission()`                     | `{ permission, refresh }`, read on mount and on every return to the foreground                |

## Rhythms

A `ReminderSetting` is a cadence, a `time` and what that cadence needs:

| cadence        | needs                        | schedules                                       |
| -------------- | ---------------------------- | ----------------------------------------------- |
| `daily`        | nothing                      | one daily trigger, or one weekly trigger a day  |
| `selectedDays` | `days`, a list of `WEEKDAYS` | one weekly trigger per day, in the week's order |
| `weekly`       | `day`, a weekday or `null`   | one weekly trigger, or none while `day` is null |
| `notNow`       | nothing                      | nothing: the person declined                    |

`REMINDER_CADENCES` lists the four cadences, and `WEEKDAYS` the seven days.

- One trigger carries one content. So `daily` is one daily trigger while `content` returns the same
  for all seven weekdays, and seven weekly triggers once one day differs, such as a Sunday review.
  Content is compared as the JSON the native module receives.
- `time` is wall-clock local time, `{ hour, minute }`, with no timezone. A trigger fires in the zone
  the device is in, so 20:00 stays 20:00 after a flight.
- `WEEKDAYS` starts on Monday. The Package numbers each day as the weekly trigger does, 1 for Sunday
  to 7 for Saturday.

Helpers for the screens that edit a rhythm:

| function                     | returns                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- |
| `rhythmCovers(setting, day)` | whether the rhythm reminds on `day`; `null`, no answer yet, reminds on none |
| `withWeekday(setting, day)`  | the one rhythm with `day` added: `notNow` becomes `weekly` on that day      |
| `reminderTimeToDate(time)`   | the time on today's date, for a time picker that takes a `Date`             |
| `reminderTimeFromDate(date)` | the `{ hour, minute }` of the date a picker returns                         |

`withWeekday` keeps `daily`, adds the day to `selectedDays`, and turns a `weekly` on another day
into `selectedDays` of both. A rhythm with no answer yet starts from
`{ cadence: "notNow", time }`.

## Scheduling

`applyReminder(setting, isPermissionGranted)` is the one writer of reminders. Each call states the
whole rhythm:

1. It writes `setting` to the storage first, before the permission counts: a denial keeps the
   person's answer, which the launch and a later grant schedule.
2. It cancels every scheduled notification whose identifier starts with `<idPrefix>rhythm-`, and
   only those.
3. It schedules the rhythm when `setting` is not `null` and the permission is granted.

Calls run one after another, in the order they were made, so two quick changes leave the second
rhythm scheduled. `rescheduleStoredReminder()` applies the stored rhythm on launch, because iOS drops
scheduled notifications on a restore, a reinstall or past its limit of 64. It never shows the
dialog, and with no stored rhythm it touches nothing.

The rhythm shares its id space and its queue with the dated window and the trial notice:
[Ids and the queue](dated-reminders.md#ids-and-the-queue).
