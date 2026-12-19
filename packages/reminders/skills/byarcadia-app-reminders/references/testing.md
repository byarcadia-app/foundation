# Testing

Part of the `byarcadia-app-reminders` skill. Read it to test a screen or a module that uses the reminders.

## Testing

The Package reaches the SDK only through the module the app passes in. In the app's tests, pass an
object of type `ReminderNotifications & TrialNoticeNotifications` in its place: the five calls of the
table below, and `SchedulableTriggerInputTypes` with `DAILY: "daily"` and `WEEKLY: "weekly"`.

| call                                | the Package passes or reads                          |
| ----------------------------------- | ---------------------------------------------------- |
| `getPermissionsAsync`               | reads `granted` and `canAskAgain`                    |
| `requestPermissionsAsync`           | reads `granted`                                      |
| `getAllScheduledNotificationsAsync` | reads each `identifier`                              |
| `cancelScheduledNotificationAsync`  | an identifier under `idPrefix`                       |
| `scheduleNotificationAsync`         | `{ identifier, content, trigger }`, one per reminder |

The module also carries the date trigger of the dated window and the trial notice, as
expo-notifications does: `SchedulableTriggerInputTypes` has `DATE: "date"` too, and
`scheduleNotificationAsync` takes a `{ type: DATE, date }` trigger.

`createNotificationTap` takes a `NotificationTapNotifications`: `DEFAULT_ACTION_IDENTIFIER`, `useLastNotificationResponse`, a hook
that returns `undefined`, `null` or the last tap's response, and `clearLastNotificationResponse`.
