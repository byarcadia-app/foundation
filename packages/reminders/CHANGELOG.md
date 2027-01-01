# @byarcadia-app/reminders

## 0.6.7

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.6.6

### Patch Changes

- cc9466d: `byarcadia-app-design` says what a paywall shows: the amount billed as the largest price, the plan's name, length and renewal, a trial's length and the price after it, and no trial switch or discount as it closes. The `reminders` skill keeps advertising out of notifications, which Apple bars in local ones too.

## 0.6.5

### Patch Changes

- 004169e: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-reminders/references/`. The README is the entry page: its Exports table links each export to its docs.
- 7db6026: The type declarations list the same exports in a new order. No API changes.

## 0.6.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.6.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The Setup example keeps the reminder entry in the app's one storage registry in place of a second `createStorage`, and the skill holds the permission flow in one place.
- 63c1a8c: The Package skill is 500 lines or fewer. Its dated reminders, trial notice and notification tap sections live in `skills/byarcadia-app-reminders/references/`, each behind one line in `SKILL.md` that says when to open it.

## 0.6.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.6.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the reminders, the golden hour window and the notification tap live in the reminders module, `src/modules/reminders/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.6.0

### Minor Changes

- 9fb39ba: **Breaking:** `applyDatedReminders` takes one `compute` in place of the window and the permission.
  In its turn of the queue it reads the permission and calls `compute({ isPermissionGranted })`,
  which returns the window or `null`. A read made before the call can no longer land after a newer
  call's, so the app drops its own guard against an older call, such as a run counter.

  ```diff
  - const isPermissionGranted = await hasReminderPermission();
  - if (run !== latestRun) {
  -   return;
  - }
  - await applyDatedReminders(window, isPermissionGranted);
  + await applyDatedReminders(() => window);
  ```

  Of two calls close together, only the later one's window is written: a call whose turn has not
  started when a newer call of the window arrives reads no permission, calls no `compute`, writes
  nothing and resolves `"replaced"`. So the call resolves `number | "replaced"`. `compute` runs on a
  refusal too, so a rule such as storing the switch as off moves inside it. It returns the window,
  not a promise: an async `compute` fails the type check. `DatedWindow<Content>` types it outside the
  call.

## 0.5.0

### Minor Changes

- e914c9b: An app whose only reminder is the dated window, such as a golden hour reminder, states no rhythm:
  `createReminders` takes a config with no `content` and no `storage`. What it returns then has no
  `applyReminder` and no `rescheduleStoredReminder`, and its type is `DatedOnlyReminders<Content>`, or
  `DatedOnlyRemindersWithTrialNotice<Content>` with `trialNotice`. `content` and `storage` come
  together or not at all: one without the other is a type error.

  ```diff
    createReminders({
      notifications: Notifications,
      idPrefix: "reminder:",
  -   content: () => ({}),
  -   storage: { read: () => null, write: () => undefined },
      onError: captureException,
    });
  ```

  An app with a rhythm changes nothing: its config, its object and the `Reminders` type keep every
  field they have.

## 0.4.0

### Minor Changes

- 5d5a6fc: **Breaking:** `Reminders` has a required `applyDatedReminders`. An object the app builds itself and
  types as `Reminders`, such as a test double, adds it. What `createReminders` returns has it already,
  and a bare `Reminders` annotation still accepts it.

  ```diff
    const reminders: Reminders = {
      // …the other functions
  +   applyDatedReminders: async () => 0,
    };
  ```

  `createReminders` returns `applyDatedReminders(reminders, isPermissionGranted)`, the one writer of a
  window of dated reminders, each with its own `date` and `content`. Each call states the whole
  window: it cancels every id under `<idPrefix>dated-`, then schedules one date trigger per reminder
  still ahead, in date order, while the permission is granted. It schedules at most 64 less what the
  Package already holds, the rhythm's triggers and the trial notice, drops the rest from the end, and
  resolves how many it scheduled. It runs in the same queue as the rhythm and the trial notice, and no
  cancel of one reaches the ids of another.

  `Reminders<Content>` takes the SDK's content type, for the entries of `applyDatedReminders`. A bare
  `Reminders` defaults it to `never`, and its `applyDatedReminders` takes only `null` or `[]`.

## 0.3.0

### Minor Changes

- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

- 41c0b0c: A launch reschedule never brings back a rhythm the person just replaced. `rescheduleStoredReminder` reads the stored rhythm and the permission inside its own queued step, so it sees every `applyReminder` queued before it: "not now" applied while the launch waits on iOS stays stored with nothing scheduled, and `applyReminder(B)` then `rescheduleStoredReminder()` in one tick leaves `B`.

  `createReminders` and `createNotificationTap` take an optional `onError(cause, { operation })` for what no caller awaits: `useReminderPermission`'s read on mount and on a return to the foreground reports as `"readPermission"`, and a throwing `onTap` reports as `"tap"` and no longer stops the tap from opening `href`. Without `onError`, a failed permission read is dropped and a throw from `onTap` is rethrown on a later task, as is a throw from `onError` itself. A promise the app holds from `applyReminder` or `rescheduleStoredReminder` still rejects to the app and never reaches `onError`. The Package exports `RemindersOnError` and `RemindersOperation`.

- 7fb6061: **Breaking:** `createReminders` owns the trial notice, and `createTrialNotice` is gone. Pass `trialNotice: { href }` to `createReminders` and call the `applyTrialNotice` it returns; a config without `trialNotice` returns none. The app declares `idPrefix` once, and the Package splits it: the rhythm's ids are `<idPrefix>rhythm-<n>` and the notice's is `<idPrefix>trial-end`, so a cancel reaches only its own. `applyReminder`, `rescheduleStoredReminder` and `applyTrialNotice` share one serial queue, which has no timeout: a step whose SDK call never settles holds the steps after it. The `notifications` you pass must now carry the date trigger as expo-notifications does (`SchedulableTriggerInputTypes.DATE`).

  ```diff
  - export const { applyReminder } = createReminders({ notifications, idPrefix: "reminder:", content, storage });
  - export const { applyTrialNotice } = createTrialNotice({
  -   notifications,
  -   idPrefix: "trial:",
  -   reminderIdPrefix: "reminder:",
  -   href: "/settings",
  - });
  + export const { applyReminder, applyTrialNotice } = createReminders({
  +   notifications,
  +   idPrefix: "reminder:",
  +   content,
  +   storage,
  +   trialNotice: { href: "/settings" },
  + });
  ```

  Notifications scheduled under the old ids, `reminder:<n>` and `trial:end`, are not reached by the new cancels: apply the rhythm and the notice again once after the update, and cancel the old ids if you must. `TrialNoticeConfig`, `TrialNotice` and `reminderIdPrefix` are removed.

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
