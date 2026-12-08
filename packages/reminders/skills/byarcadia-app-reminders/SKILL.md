---
name: byarcadia-app-reminders
description: Set up, use and upgrade @byarcadia-app/reminders, local reminders for a byArcadia Expo Router app on its own expo-notifications. The app passes the module in; createReminders stores the person's rhythm, schedules it under the app's id prefix, puts it back on every launch and reads the permission, schedules a window of dated reminders each with its own date and content, and with trialNotice in its config also schedules the trial-end notice; createNotificationTap handles a tap on a notification. Use when the app adds a daily or weekly reminder, a reminder whose time or text changes each day, a reminder setting or onboarding step, a notification permission prompt or a Settings notice, a trial-end notice, or a screen a notification opens; when a reminder goes missing after a reinstall or a grant in Settings; or when it bumps @byarcadia-app/reminders to a version with breaking changes.
---

# @byarcadia-app/reminders

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/reminders`. Its README sections below are copied from that version's
README.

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
   call from the module's `index.ts`.
5. Set the notification handler and call `rescheduleStoredReminder()` at module scope in the root
   layout, and report its rejection.
6. Ask the owner for the reminder's copy and whether any weekday says something else. `content`
   returns it, from the app's i18n strings.
7. Wire the screens: the rhythm picker calls `applyReminder` with the permission it holds, and the
   button that turns the reminder on calls `requestReminderPermission()` first.
8. Run the app's type check, then the app on a device: a weekly reminder a minute ahead fires.

An app whose only reminder is a dated window, such as a golden hour reminder, has no rhythm: it
skips steps 3 and 6, passes no `content` and no `storage`, and sets only the handler in step 5. Its
screens call `applyDatedReminders` on every launch and every change, as "Dated reminders" below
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

```ts
// src/modules/reminders/reminders.ts
import { createReminders, reminderSettingSchema } from "@byarcadia-app/reminders";
import { createStorage } from "@byarcadia-app/storage";
import * as Notifications from "expo-notifications";
import { z } from "zod";

import { mmkv } from "@/infra/storage";
import i18n from "@/localization";

const { getStored, setStored, useStored } = createStorage(mmkv, {
  reminder: { key: "@my-app/reminder", schema: z.nullable(reminderSettingSchema), default: null },
});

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

The person decides, on a tap; the app reads everything else.

- The screen that offers the reminder renders from `useReminderPermission().permission`: `null`
  while it reads, `granted`, a refusal iOS can still ask about, or `canAskAgain: false`.
- The button that turns a reminder on calls `requestReminderPermission()`, then
  `applyReminder(setting, granted)` with its answer. A refusal still stores the rhythm.
- With `canAskAgain: false` the button opens Settings, `Linking.openSettings()`, in place of the
  dialog. The hook reads again when the person comes back.
- Mount the grant replay of the Permission section below once, in a layout every signed-in screen
  shares, so a grant made in Settings schedules the stored rhythm.
- Report a rejection of `applyReminder` or `rescheduleStoredReminder` with its cause: it is a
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
   the dates depend on, such as a place, and on a grant made in Settings. Report its rejection.
4. Run the app on a device with a first date a minute ahead: it fires, with its own text.

## Wire the trial notice and the tap

Do this when the app sells a free trial, or opens a screen from a notification.

1. Read the app's store state for the trial's end and whether it renews, its first-run gate, its
   router and its i18n copy for the notice.
2. Add `trialNotice: { href }` to the `createReminders` config, and export `idPrefix` and the
   `href` as constants. Create the tap hook in a module of its own,
   `src/modules/reminders/notification-tap.ts`, with the same `href`.
3. Call `applyTrialNotice` in an effect of the layout every signed-in screen shares, once the store
   has answered and the permission is read. Pass `null` for `trialEndsAt` when the trial no longer
   renews. The app passes `trialEndsAt`; the Package never reads the store.
4. Mount the tap hook in the layout a cold start from a tap reaches, one that renders after the
   first-run gate opens. `navigate` calls the router, `isGateOpen` reads the gate, and `onTap`
   calls the app's tracking by the ids it picks, if it has any: `<idPrefix>trial-end` for the
   notice, ids under `<idPrefix>rhythm-` for the rhythm and under `<idPrefix>dated-` for the dated
   window.
5. Run the app on a device with a trial a day and a few minutes ahead: the notice arrives, and a
   tap opens `href` once.

<!-- README.md#trial-notice -->

## Trial notice

`createReminders` schedules the one notice that a free trial is about to end when its config has
`trialNotice`. The returned object has `applyTrialNotice` then, and only then: a config without
`trialNotice` returns no such function, and the type says so.

```ts
// src/modules/reminders/reminders.ts
export const REMINDER_ID_PREFIX = "reminder:";
export const TRIAL_NOTICE_HREF = "/(app)/(tabs)/settings";

export const {
  applyReminder,
  applyTrialNotice,
  rescheduleStoredReminder,
  requestReminderPermission,
  useReminderPermission,
} = createReminders({
  notifications: Notifications,
  idPrefix: REMINDER_ID_PREFIX,
  content: () => ({ body: i18n.t("reminder.body") }),
  storage: {
    read: () => getStored("reminder"),
    write: (setting) => setStored("reminder", setting),
  },
  trialNotice: { href: TRIAL_NOTICE_HREF },
});
```

Mount the call once, in the layout every signed-in screen shares, from the store's state and the
permission the app already reads:

```tsx
const { permission } = useReminderPermission();
const { isPremiumKnown, trialEndsAt, willRenew } = usePremium(); // the app's store state
const priceLabel = useAnnualPriceLabel();

useEffect(() => {
  // Until the store answers, "no trial" is a default, and acting on it would cancel a real one.
  if (!isPremiumKnown || permission === null) {
    return;
  }
  applyTrialNotice({
    // A trial cancelled in the store still runs to its end, and needs no notice about it.
    trialEndsAt: willRenew === false ? null : trialEndsAt,
    isPermissionGranted: permission.granted,
    content: { body: i18n.t("trial.notice.body", { price: priceLabel }) },
  }).catch(report);
}, [isPremiumKnown, trialEndsAt, willRenew, permission, priceLabel]);
```

| field                 | type                     |                                                                  |
| --------------------- | ------------------------ | ---------------------------------------------------------------- |
| `trialEndsAt`         | `Date \| string \| null` | on each call: the trial's end, or the ISO string; `null` is none |
| `isPermissionGranted` | `boolean`                | on each call: the permission the app holds                       |
| `content`             | the SDK's content        | on each call: what the notice shows, typed as the SDK types it   |

- The notice lands a day before the trial ends, at the same time of day. A time between 22:00 and
  08:00 moves back to the latest 20:00 before it: earlier, never later, so the notice always comes
  at least a day ahead.
- Each call states the whole truth. It cancels the notice, then schedules one only for a date still
  ahead and with the permission, so a call with no trial, no permission or a past date leaves none.
- The id is `<idPrefix>trial-end`, and the call cancels that one id and nothing else. It runs in the
  same queue as the rhythm: see "Ids and the queue".
- `content` gets `trialNotice.href` added to its `data` as `url`, over any `url` it carries. The
  notice is a date trigger, so it does not repeat.

<!-- /README.md#trial-notice -->

<!-- README.md#notification-tap -->

## Notification tap

`createNotificationTap` returns a hook that handles the person's tap on a notification: it reports
the tap, and opens the one address the app allows. Mount the hook once, in the layout a cold start
from a tap reaches.

```ts
// src/modules/reminders/notification-tap.ts
import { createNotificationTap } from "@byarcadia-app/reminders";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";

import { track } from "@/infra/analytics";
import { getStored } from "@/infra/storage";

import { REMINDER_ID_PREFIX, TRIAL_NOTICE_HREF } from "./reminders"; // the app's `idPrefix` and `href`

export const useNotificationTap = createNotificationTap({
  notifications: Notifications,
  href: TRIAL_NOTICE_HREF,
  isGateOpen: () => getStored("onboardingComplete"),
  navigate: (href) => router.navigate(href),
  // Every notification of the app reaches `onTap`, so the app picks the ones it tracks.
  onTap: (identifier) => {
    if (identifier === `${REMINDER_ID_PREFIX}trial-end`) {
      track("notification_opened", { kind: "trial" });
    } else if (identifier.startsWith(`${REMINDER_ID_PREFIX}rhythm-`)) {
      track("notification_opened", { kind: "reminder" });
    } else if (identifier.startsWith(`${REMINDER_ID_PREFIX}dated-`)) {
      track("notification_opened", { kind: "dated" });
    }
  },
});
```

| field           | type                             |                                                                 |
| --------------- | -------------------------------- | --------------------------------------------------------------- |
| `notifications` | `NotificationTapNotifications`   | the app's `import * as Notifications from "expo-notifications"` |
| `href`          | `string`                         | the one address a tap may open                                  |
| `isGateOpen`    | `() => boolean`                  | the first-run gate, read when a tap arrives                     |
| `navigate`      | `(href) => void`                 | opens the href, such as `router.navigate`; typed as `href` is   |
| `onTap`         | `(identifier) => void`           | optional; called once per tap, for the app's tracking           |
| `onError`       | `(cause, { operation }) => void` | optional; hears an `onTap` that throws, as `"tap"`              |

For a response in the default action, in this order:

1. `onTap` runs once per `identifier@date`. The count is held in the factory, not in the hook, so a
   remount of the layout that holds the same response does not count it again.
2. Only a `data.url` equal to `href` goes on. It is compared and never followed: `data` is whatever
   was scheduled. A tap on a reminder, which carries no address, only opens the app.
3. While `isGateOpen()` is false it stops. The response stays, and `isGateOpen` is read again only
   when a response arrives or the hook mounts: mount the hook in a layout that renders after the
   gate opens, and the next mount navigates. A way in that calls `navigate` on its own skips the
   gate.
4. It clears the response, then calls `navigate(href)`: a remount cannot open the href again.

An action other than the default, such as one from a category the app adds, is ignored whole.

<!-- /README.md#notification-tap -->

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
