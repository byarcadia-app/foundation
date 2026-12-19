# The notification permission

Part of the `byarcadia-app-reminders` skill. Read it to ask for the permission, to show it, or to handle a grant made in Settings.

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

## Build the permission flow

The person decides, on a tap; the app reads everything else. The Permission section above holds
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
