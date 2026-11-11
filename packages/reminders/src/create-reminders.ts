import type {
  ReminderNotifications,
  ReminderPermission,
  ReminderTriggerTypes,
} from "./notifications.ts";
import type { ReminderSetting, Weekday } from "./reminder.ts";
import type { RemindersOnError } from "./report-error.ts";
import { reminderRequests } from "./schedule.ts";
import { createUseReminderPermission } from "./use-reminder-permission.ts";
import type { ReminderPermissionState } from "./use-reminder-permission.ts";

/** Where the app keeps the rhythm the person last agreed to; `null` is no rhythm. */
export type ReminderStorage = {
  read: () => ReminderSetting | null;
  write: (setting: ReminderSetting | null) => void;
};

export type RemindersConfig<Content, Types extends ReminderTriggerTypes> = {
  /** The app's module: `import * as Notifications from "expo-notifications"`. */
  notifications: ReminderNotifications<Content, Types>;
  /** Names every reminder, and the cancel reaches only names under it. */
  idPrefix: string;
  /** What the notification on `weekday` shows, read each time a rhythm is scheduled. */
  content: (weekday: Weekday) => NoInfer<Content>;
  storage: ReminderStorage;
  /**
   * Called for a read nobody awaits: `useReminderPermission`'s read on mount and on a return to the
   * foreground. A promise the app holds rejects to the app and never reaches this. Without it, or
   * when it throws, a later task rethrows the error.
   */
  onError?: RemindersOnError;
};

export type Reminders = {
  /** What iOS reports; never shows its dialog. */
  readReminderPermission: () => Promise<ReminderPermission>;
  hasReminderPermission: () => Promise<boolean>;
  /** Shows iOS's dialog while iOS can still ask; call it on the person's tap only. */
  requestReminderPermission: () => Promise<boolean>;
  /** Stores the rhythm, cancels every reminder, and schedules the rhythm with the permission. */
  applyReminder: (setting: ReminderSetting | null, isPermissionGranted: boolean) => Promise<void>;
  /** Schedules the stored rhythm again, with the permission it reads; for each launch. */
  rescheduleStoredReminder: () => Promise<void>;
  /** The permission, read on mount and on every return to the foreground. */
  useReminderPermission: () => ReminderPermissionState;
};

export function createReminders<Content, Types extends ReminderTriggerTypes>(
  config: RemindersConfig<Content, Types>,
): Reminders {
  const { notifications } = config;
  if (config.idPrefix === "") {
    throw new Error(
      "createReminders needs a non-empty idPrefix: every identifier starts with an empty one, so the cancel would reach all of the app's notifications.",
    );
  }

  // Never cached: iOS answers from its own record, and a copy goes stale once Settings changes it.
  const readReminderPermission: Reminders["readReminderPermission"] = async () => {
    const { granted, canAskAgain } = await notifications.getPermissionsAsync();
    return { granted, canAskAgain };
  };

  const hasReminderPermission: Reminders["hasReminderPermission"] = async () => {
    const { granted } = await readReminderPermission();
    return granted;
  };

  const requestReminderPermission: Reminders["requestReminderPermission"] = async () => {
    const current = await readReminderPermission();
    if (current.granted) {
      return true;
    }
    // iOS shows no dialog then, and a request would return the old refusal without asking.
    if (!current.canAskAgain) {
      return false;
    }
    const requested = await notifications.requestPermissionsAsync();
    return requested.granted;
  };

  // Only names under the prefix: cancelling all would take the app's other notifications with them.
  const cancelReminders = async () => {
    const scheduled = await notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter(({ identifier }) => identifier.startsWith(config.idPrefix))
        .map(({ identifier }) => notifications.cancelScheduledNotificationAsync(identifier)),
    );
  };

  const replaceReminders = async (
    setting: ReminderSetting | null,
    isPermissionGranted: boolean,
  ) => {
    // Stored before the permission counts: a denial must not erase the person's answer, which the
    // launch and a later grant schedule again.
    config.storage.write(setting);
    // Each call states the whole rhythm, so whatever is scheduled is stale.
    await cancelReminders();
    if (!setting || !isPermissionGranted) {
      return;
    }
    const requests = reminderRequests(setting, config, notifications.SchedulableTriggerInputTypes);
    await Promise.all(requests.map((request) => notifications.scheduleNotificationAsync(request)));
  };

  // Two overlapping cancel-then-schedule runs interleave, and can leave both rhythms scheduled or
  // neither; each call waits for the one before it.
  let pending: Promise<void> = Promise.resolve();

  const enqueue = (step: () => Promise<void>): Promise<void> => {
    const run = pending.then(step);
    // The chain outlives a rejection, which the caller still receives.
    pending = run.catch(() => undefined);
    return run;
  };

  const applyReminder: Reminders["applyReminder"] = (setting, isPermissionGranted) =>
    enqueue(() => replaceReminders(setting, isPermissionGranted));

  // iOS drops scheduled notifications on a restore, a reinstall or past its limit of 64. The step
  // reads the rhythm and the permission in its own turn, so it sees every write queued before it.
  const rescheduleStoredReminder: Reminders["rescheduleStoredReminder"] = () =>
    enqueue(async () => {
      const stored = config.storage.read();
      if (!stored) {
        return;
      }
      await replaceReminders(stored, await hasReminderPermission());
    });

  return {
    readReminderPermission,
    hasReminderPermission,
    requestReminderPermission,
    applyReminder,
    rescheduleStoredReminder,
    useReminderPermission: createUseReminderPermission(readReminderPermission, config.onError),
  };
}
