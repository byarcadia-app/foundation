---
name: byarcadia-app-reminders
description: "@byarcadia-app/reminders: local reminders on the app's own expo-notifications: a stored rhythm, dated reminders, a trial-end notice and a notification tap. Use when the app adds a daily or weekly reminder, a reminder whose time or text changes each day, a reminder setting or onboarding step, a notification permission prompt or a Settings notice, a trial-end notice, or a screen a notification opens; when a reminder goes missing after a reinstall or a grant in Settings; or when it bumps @byarcadia-app/reminders to a version with breaking changes."
---

# @byarcadia-app/reminders

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/reminders`. Its README sections are copied from that version's README, here and in `references/`.

## When to reach for it

- The app reminds the person at a time they pick: every day, on days they pick, or once a week.
- The reminder survives a restart, a reinstall and a restore, and comes back once the person grants
  the permission in Settings.
- The permission dialog shows on a tap only, and a refusal leads to Settings rather than a dialog
  iOS will not show.
- The reminder's time or text changes from day to day, such as one before each day's golden hour:
  the app computes the next days and states the whole window (`applyDatedReminders`).
- The app sells a free trial and warns the person a day before it ends (`trialNotice`).
- A tap on a notification opens one screen the app allows, once and behind the first-run gate
  (`createNotificationTap`).

Call expo-notifications directly for anything else: push notifications, categories and actions,
and the badge. Give each notification the app schedules itself an identifier outside `idPrefix`, so
the Package's cancels never reach it.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and what it runs at module scope;
   - `package.json`, for `expo-notifications`, `@byarcadia-app/storage` and `zod`;
   - the notifications the app already schedules, and the prefixes of their identifiers;
   - the i18n setup, for the reminder's copy.
2. Install with pnpm, as the Install section below shows: `pnpm expo install` picks the
   expo-notifications of the app's Expo SDK. It is a native module, so the development build needs
   a rebuild before it runs.
3. Store the rhythm. With `@byarcadia-app/storage`, add an entry whose schema is
   `z.nullable(reminderSettingSchema)` and whose default is `null`; without it, `storage` is any
   `read` and `write` pair over a value the app parses with `reminderSettingSchema`.
4. Create the reminders once, in `src/modules/reminders/reminders.ts`, and export what the screens
   call from the module's `index.ts`. Pass `onError: captureException`, and with
   `@byarcadia-app/error-reporting` add the Package's `"readPermission"` and `"tap"` to the app's
   list of operations.
5. Set the notification handler and call `rescheduleStoredReminder()` at module scope in the root
   layout, and report its rejection.
6. Ask the owner for the reminder's copy and whether any weekday says something else. `content`
   returns it, from the app's i18n strings.
7. Wire the screens as [Build the permission flow](#build-the-permission-flow) says.
8. Run the app's type check, then the app on a device: a weekly reminder a minute ahead fires.

An app whose only reminder is a dated window, such as a golden hour reminder, has no rhythm: it
skips steps 3 and 6, passes no `content` and no `storage`, and sets only the handler in step 5. Its
screens call `applyDatedReminders` on every launch and every change, as `references/dated-reminders.md`
shows, and the check in step 8 is a dated reminder a minute ahead.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/reminders zod
pnpm expo install expo-notifications
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react`         | ^19.0.0 |
| `react-native`  | >= 0.88 |
| `zod`           | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-notifications, sets its notification handler at module scope in its root
layout, and passes the module in. The Package never imports expo-notifications: the SDK's peer is
all of `expo`, so its version follows the app's Expo SDK.

The rhythm is an entry of the app's storage registry, `null` by default:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  reminder: { key: "@my-app/reminder", schema: z.nullable(reminderSettingSchema), default: null },
});
```

```ts
// src/modules/reminders/reminders.ts
import { createReminders } from "@byarcadia-app/reminders";
import * as Notifications from "expo-notifications";

import { getStored, setStored, useStored } from "@/infra/storage";
import i18n from "@/localization";

export const useStoredReminder = () => useStored("reminder")[0];

export const {
  applyReminder,
  rescheduleStoredReminder,
  requestReminderPermission,
  useReminderPermission,
} = createReminders({
  notifications: Notifications,
  idPrefix: "reminder:",
  content: () => ({ body: i18n.t("reminder.body") }),
  storage: {
    read: () => getStored("reminder"),
    write: (setting) => setStored("reminder", setting),
  },
});
```

The module's entry exports what the screens and the root layout call:

```ts
// src/modules/reminders/index.ts
export {
  applyReminder,
  requestReminderPermission,
  rescheduleStoredReminder,
  useReminderPermission,
  useStoredReminder,
} from "./reminders";
```

```tsx
// src/app/_layout.tsx
import * as Notifications from "expo-notifications";

import { rescheduleStoredReminder } from "@/modules/reminders";

// Without a handler, a reminder that arrives while the app is open shows nothing.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

rescheduleStoredReminder().catch(report);
```

<!-- /README.md#setup -->

<!-- README.md#createreminders -->

## createReminders

| field           | type                                                |                                                                 |
| --------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| `notifications` | `ReminderNotifications`                             | the app's `import * as Notifications from "expo-notifications"` |
| `idPrefix`      | `string`                                            | the app's one prefix; its ids are in "Ids and the queue"        |
| `content`       | `(weekday) => content`                              | the rhythm's: what the notification on that weekday shows       |
| `storage`       | `{ read: () => setting; write: (setting) => void }` | the rhythm's: where it lives; `null` is no rhythm               |
| `trialNotice`   | `{ href: string }`                                  | optional; adds `applyTrialNotice`; `href` is where a tap lands  |
| `onError`       | `(cause, { operation }) => void`                    | optional; reports the reads nobody awaits                       |

- `createReminders` throws on an empty `idPrefix`: every identifier starts with one, so a cancel
  would reach all of the app's notifications. A notification the app schedules itself takes a
  prefix of its own.
- `content` and `storage` come together or not at all. An app with only the dated window leaves
  both out, and its object has no `applyReminder` and no `rescheduleStoredReminder`; see "Dated
  reminders". Passing one without the other is a type error.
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

<!-- /README.md#createreminders -->

## Build the permission flow

The person decides, on a tap; the app reads everything else. The Permission section below holds
the rules; this is the procedure, in the one place it lives:

1. Render the screen that offers the reminder from `useReminderPermission().permission`: `null`
   while it reads, `granted`, a refusal iOS can still ask about, or `canAskAgain: false`.
2. Make the button that turns a reminder on call `requestReminderPermission()`, then
   `applyReminder(setting, granted)` with its answer. A refusal still stores the rhythm. The rhythm
   picker calls `applyReminder` with the permission the screen holds.
3. With `canAskAgain: false` the button opens Settings, `Linking.openSettings()`, in place of the
   dialog.
4. Mount the grant replay of the Permission section once, in a layout every signed-in screen shares,
   so a grant made in Settings schedules the stored rhythm. A dated window is applied again there
   too.
5. Report a rejection of `applyReminder` or `rescheduleStoredReminder` with its cause: it is a
   native failure, and the person has nothing to act on. With `@byarcadia-app/error-reporting`, use
   an operation of the app's own `Operation` union, such as `"reminder.reschedule"`.

<!-- README.md#permission -->

## Permission

Only a person's tap shows iOS's dialog: call `requestReminderPermission()` from the button that
turns a reminder on, never from a launch or a "Next". Everything else reads.

- It resolves `true` without the dialog once the permission is granted.
- With `canAskAgain: false`, iOS shows no dialog, and asking would return the old refusal without
  saying it never asked. It resolves `false` without calling the SDK; send the person to Settings.
- The `permission` of `useReminderPermission()` is `null` until the first read answers. The hook
  reads again on every return to the foreground, so a grant made in Settings reaches the screen as
  the person comes back. An unchanged answer keeps its identity, and `refresh()` reads on demand.

A grant made in Settings schedules nothing by itself. Apply the stored rhythm once it lands:

```tsx
const { permission } = useReminderPermission();
const wasGranted = useRef<boolean | null>(null);

useEffect(() => {
  if (permission === null) {
    return;
  }
  if (wasGranted.current === false && permission.granted) {
    rescheduleStoredReminder().catch(report);
  }
  wasGranted.current = permission.granted;
}, [permission]);
```

<!-- /README.md#permission -->

<!-- README.md#rhythms -->

## Rhythms

A `ReminderSetting` is a cadence, a `time` and what that cadence needs:

| cadence        | needs                        | schedules                                       |
| -------------- | ---------------------------- | ----------------------------------------------- |
| `daily`        | nothing                      | one daily trigger, or one weekly trigger a day  |
| `selectedDays` | `days`, a list of `WEEKDAYS` | one weekly trigger per day, in the week's order |
| `weekly`       | `day`, a weekday or `null`   | one weekly trigger, or none while `day` is null |
| `notNow`       | nothing                      | nothing: the person declined                    |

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

<!-- /README.md#rhythms -->

## References

- [`references/dated-reminders.md`](references/dated-reminders.md): open it when a reminder's time or text changes each day, the queue of ids needs a rule, or the app has no rhythm.
- [`references/trial-notice-and-tap.md`](references/trial-notice-and-tap.md): open it when the app adds a trial-end notice or a screen a tap on a notification opens.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/reminders/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/reminders@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. A change to `reminderSettingSchema` names how a rhythm stored by the older version reads. Check
   the app's stored entry against it.
6. Run the app's type check and tests, then the app.
