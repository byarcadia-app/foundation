import type { ReminderNotifications, ReminderTriggerTypes } from "./notifications.ts";
import type { ReminderSetting, Weekday } from "./reminder.ts";
import { reminderRequests } from "./schedule.ts";

/** Where the app keeps the rhythm the person last agreed to; `null` is no rhythm. */
export type ReminderStorage = {
  read: () => ReminderSetting | null;
  write: (setting: ReminderSetting | null) => void;
};

/** The rhythm's two writers, which exist only when the app has a rhythm. */
export type Rhythm = {
  /** Stores the rhythm, cancels the rhythm's reminders, and schedules it with the permission. */
  applyReminder: (setting: ReminderSetting | null, isPermissionGranted: boolean) => Promise<void>;
  /** Schedules the stored rhythm again, with the permission it reads; for each launch. */
  rescheduleStoredReminder: () => Promise<void>;
};

/** What the app says about its rhythm, and where the rhythm's ids live. */
type RhythmSetting<Content> = {
  rhythmPrefix: string;
  content: (weekday: Weekday) => Content;
  storage: ReminderStorage;
};

/** The factory's shared parts: its one queue, and the permission read without the dialog. */
type RhythmContext = {
  enqueue: <Result>(step: () => Promise<Result>) => Promise<Result>;
  hasReminderPermission: () => Promise<boolean>;
};

export function createRhythm<Content, Types extends ReminderTriggerTypes>(
  notifications: ReminderNotifications<Content, Types>,
  { rhythmPrefix, content, storage }: RhythmSetting<Content>,
  { enqueue, hasReminderPermission }: RhythmContext,
): Rhythm {
  // Only names under the rhythm's prefix: cancelling all would take the app's other notifications,
  // the dated window and the trial notice with them.
  const cancelReminders = async () => {
    const scheduled = await notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter(({ identifier }) => identifier.startsWith(rhythmPrefix))
        .map(({ identifier }) => notifications.cancelScheduledNotificationAsync(identifier)),
    );
  };

  const replaceReminders = async (
    setting: ReminderSetting | null,
    isPermissionGranted: boolean,
  ) => {
    // Stored before the permission counts: a denial must not erase the person's answer, which the
    // launch and a later grant schedule again.
    storage.write(setting);
    // Each call states the whole rhythm, so whatever is scheduled is stale.
    await cancelReminders();
    if (!setting || !isPermissionGranted) {
      return;
    }
    const requests = reminderRequests(
      setting,
      { idPrefix: rhythmPrefix, content },
      notifications.SchedulableTriggerInputTypes,
    );
    await Promise.all(requests.map((request) => notifications.scheduleNotificationAsync(request)));
  };

  return {
    applyReminder: (setting, isPermissionGranted) =>
      enqueue(() => replaceReminders(setting, isPermissionGranted)),
    // iOS drops scheduled notifications on a restore, a reinstall or past its limit of 64. The step
    // reads the rhythm and the permission in its own turn, so it sees every write queued before it.
    rescheduleStoredReminder: () =>
      enqueue(async () => {
        const stored = storage.read();
        if (!stored) {
          return;
        }
        await replaceReminders(stored, await hasReminderPermission());
      }),
  };
}
