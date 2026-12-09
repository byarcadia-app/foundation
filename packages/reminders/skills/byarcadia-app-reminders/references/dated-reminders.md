# Scheduling and dated reminders

Part of the `byarcadia-app-reminders` skill. Read it to schedule reminders whose time or text changes each day, and to wire one into the app.

## Contents

- [Scheduling](#scheduling)
  - [Ids and the queue](#ids-and-the-queue)
  - [Dated reminders](#dated-reminders)
- [Wire a dated reminder](#wire-a-dated-reminder)

<!-- README.md#scheduling -->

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

### Ids and the queue

The app declares `idPrefix` once. The Package splits the id space under it:

| notification     | identifier             | its cancel reaches                 |
| ---------------- | ---------------------- | ---------------------------------- |
| the rhythm       | `<idPrefix>rhythm-<n>` | only ids under `<idPrefix>rhythm-` |
| the dated window | `<idPrefix>dated-<n>`  | only ids under `<idPrefix>dated-`  |
| trial notice     | `<idPrefix>trial-end`  | only its own id                    |

So a new rhythm cancels neither the dated window nor the notice, and neither of those cancels a
rhythm. Any other id the app schedules, outside `idPrefix`, is never reached.

`applyReminder`, `rescheduleStoredReminder`, `applyDatedReminders` and `applyTrialNotice` share one
serial queue: each step waits for the one before it. A step that rejects, such as a native failure,
rejects to its own caller and the queue runs on. The queue has no timeout, so a step whose SDK call
never settles holds every step after it.

### Dated reminders

A rhythm repeats one time with one content per weekday. A reminder whose time or text changes from
day to day, such as one before each day's golden hour, is a window of dated reminders instead. The
app computes the next days, and `applyDatedReminders` schedules one date trigger for each:

```ts
// src/modules/reminders/golden-hour-reminder.ts
import i18n from "@/localization";

import { storeGoldenHourSwitch } from "./reminder-state"; // the app's own setting
import { applyDatedReminders } from "./reminders";
import type { GoldenHour } from "./sun"; // the app's own computation

export function applyGoldenHourWindow(days: GoldenHour[]) {
  return applyDatedReminders(({ isPermissionGranted }) => {
    if (!isPermissionGranted) {
      storeGoldenHourSwitch(false);
      return null;
    }
    return days.map((day) => ({
      date: day.remindAt,
      content: { title: i18n.t("goldenHour.title"), body: `${day.place}, ${day.range}` },
    }));
  });
}
```

| argument  | type                                                       |                                                              |
| --------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| `compute` | `({ isPermissionGranted }) => { date, content }[] \| null` | the whole window, in the call's turn; `null` or `[]` is none |

Each call states the whole window, and resolves how many reminders it scheduled, or `"replaced"`:

1. In its turn of the queue, it reads the permission and calls `compute` with it. No read made
   outside the queue can land after a newer call's.
2. It cancels every scheduled notification whose identifier starts with `<idPrefix>dated-`, and
   only those.
3. With the permission granted, it drops each reminder whose `date` is not ahead, or is not a
   date, and sorts the rest by `date`.
4. It schedules them as `<idPrefix>dated-<n>`, from `0` for the soonest, up to 64 less what the
   Package already holds: the rhythm's triggers and the trial notice. The rest is dropped from the
   end.

Only the latest window is written, so the app needs no guard of its own against an older call. A
call whose turn has not started when a newer call of the window arrives reads no permission, calls
no `compute`, writes nothing and resolves `"replaced"`. A rhythm or a trial notice neither replaces
a window nor is replaced by one. A call whose turn has started runs to its end, and the newer one runs
after it.

- `compute` runs on a refusal too, so the app can act on it, such as storing its switch as off.
- `compute` returns the window, not a promise: an async one fails the type check, because its wait
  would hold every step of the queue. Await what it needs before the call. `DatedWindow<Content>`
  types it outside the call.
- A `compute` that throws rejects the call before anything is cancelled, so the window before
  stays, and the queue runs on. The calls it replaced still resolve `"replaced"`: call again once
  what `compute` reads is fixed.
- iOS keeps an app's 64 soonest notifications and drops the others. The app's own notifications
  count there too, and the Package does not count them: keep them few.
- `content` reaches the SDK as it is. A tap opens the app only; a `data.url` equal to the tap's
  `href` opens that screen, as the trial notice does.
- The Package stores no window. The app keeps what it computes from, such as the person's setting,
  and calls `applyDatedReminders` again on every launch and every change. On a launch, call it after
  `rescheduleStoredReminder()` and `applyTrialNotice`, so its count sees the rhythm and the notice.
- A rhythm or a trial notice applied after the window takes slots the window already holds. iOS
  then drops the window's furthest days, and the next call of the window counts again.

#### An app with no rhythm

An app whose only reminder is the dated window states no rhythm: its config has no `content` and
no `storage`.

```ts
// src/modules/reminders/reminders.ts
import { createReminders } from "@byarcadia-app/reminders";
import * as Notifications from "expo-notifications";

import { captureException } from "@/infra/error-reporting";

export const { applyDatedReminders, requestReminderPermission, useReminderPermission } =
  createReminders({
    notifications: Notifications,
    idPrefix: "reminder:",
    onError: captureException,
  });
```

- The object has no `applyReminder` and no `rescheduleStoredReminder`, and its type is
  `DatedOnlyReminders<Content>`; with `trialNotice`, `DatedOnlyRemindersWithTrialNotice<Content>`.
- The window still counts as held any trigger under `<idPrefix>rhythm-`, such as one an earlier
  version of the app scheduled, and nothing cancels it.

<!-- /README.md#scheduling -->

## Wire a dated reminder

Do this when the reminder's time or text changes from day to day. "Dated reminders" in the
Scheduling section above holds the code.

1. Read how the app computes each day's date and copy, and where it keeps the person's setting for
   the reminder. The Package stores no window.
2. Write one function that calls `applyDatedReminders` with a `compute` that turns the next days
   into `{ date, content }` entries. A rule on a refusal, such as storing the switch as off, goes
   inside `compute`. Remove any guard of the app's own against an older call, such as a run counter:
   a replaced call resolves `"replaced"` and writes nothing.
3. Call it on launch after `rescheduleStoredReminder()`, on every change of the setting or of what
   the dates depend on, such as a place, and in the grant replay of the permission flow. Report its
   rejection.
4. Run the app on a device with a first date a minute ahead: it fires, with its own text.
