import { replaceDatedReminders } from "./dated-reminders.ts";
import type { DatedReminder } from "./dated-reminders.ts";
import type {
  ReminderNotifications,
  ReminderPermission,
  ReminderTriggerTypes,
} from "./notifications.ts";
import { createQueue } from "./queue.ts";
import type { ReminderSetting, Weekday } from "./reminder.ts";
import type { RemindersOnError } from "./report-error.ts";
import { reminderRequests } from "./schedule.ts";
import { replaceTrialNotice } from "./trial-notice.ts";
import type {
  ApplyTrialNotice,
  TrialNoticeContent,
  TrialNoticeNotifications,
  TrialNoticeSetting,
  TrialNoticeTriggerTypes,
} from "./trial-notice.ts";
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
  /**
   * The app's one prefix. The rhythm's ids are `<idPrefix>rhythm-<n>`, the dated window's
   * `<idPrefix>dated-<n>` and the trial notice's `<idPrefix>trial-end`; each cancel reaches only its
   * own.
   */
  idPrefix: string;
  /** What the notification on `weekday` shows, read each time a rhythm is scheduled. */
  content: (weekday: Weekday) => NoInfer<Content>;
  storage: ReminderStorage;
  /** Set it to get `applyTrialNotice`, which schedules the notice that a free trial is about to end. */
  trialNotice?: TrialNoticeSetting;
  /**
   * Called for a read nobody awaits: `useReminderPermission`'s read on mount and on a return to the
   * foreground. A promise the app holds rejects to the app and never reaches this. Without it, that
   * read's failure is dropped.
   */
  onError?: RemindersOnError;
};

/** `Content` is the SDK's content input; without it, `applyDatedReminders` takes no reminder. */
export type Reminders<Content = never> = {
  /** What iOS reports; never shows its dialog. */
  readReminderPermission: () => Promise<ReminderPermission>;
  hasReminderPermission: () => Promise<boolean>;
  /** Shows iOS's dialog while iOS can still ask; call it on the person's tap only. */
  requestReminderPermission: () => Promise<boolean>;
  /** Stores the rhythm, cancels the rhythm's reminders, and schedules it with the permission. */
  applyReminder: (setting: ReminderSetting | null, isPermissionGranted: boolean) => Promise<void>;
  /** Schedules the stored rhythm again, with the permission it reads; for each launch. */
  rescheduleStoredReminder: () => Promise<void>;
  /**
   * The one writer of the dated window. Each call states the whole window: it cancels every dated
   * reminder, then schedules one per date still ahead with the permission, and resolves how many.
   */
  applyDatedReminders: (
    reminders: readonly DatedReminder<Content>[] | null,
    isPermissionGranted: boolean,
  ) => Promise<number>;
  /** The permission, read on mount and on every return to the foreground. */
  useReminderPermission: () => ReminderPermissionState;
};

/** What `createReminders` returns when the config has `trialNotice`. */
export type RemindersWithTrialNotice<Content> = Reminders<Content> & {
  /**
   * The one writer of the trial notice. Each call states the whole truth, so it cancels the notice
   * first and schedules one only for a date still ahead and with the permission.
   */
  applyTrialNotice: (call: ApplyTrialNotice<Content>) => Promise<void>;
};

export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: RemindersConfig<Content, Types> & {
    notifications: TrialNoticeNotifications<Content, Types>;
    trialNotice: TrialNoticeSetting;
  },
): RemindersWithTrialNotice<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: RemindersConfig<Content, Types> & {
    notifications: TrialNoticeNotifications<Content, Types>;
    trialNotice?: undefined;
  },
): Reminders<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: RemindersConfig<Content, Types> & {
    notifications: TrialNoticeNotifications<Content, Types>;
  },
): Reminders<Content> | RemindersWithTrialNotice<Content> {
  const { notifications } = config;
  if (config.idPrefix === "") {
    throw new Error(
      "createReminders needs a non-empty idPrefix: every identifier starts with an empty one, so the cancel would reach all of the app's notifications.",
    );
  }
  // The three id spaces never overlap, so no cancel reaches another's ids.
  const rhythmPrefix = `${config.idPrefix}rhythm-`;
  const datedPrefix = `${config.idPrefix}dated-`;
  const noticeId = `${config.idPrefix}trial-end`;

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
    config.storage.write(setting);
    // Each call states the whole rhythm, so whatever is scheduled is stale.
    await cancelReminders();
    if (!setting || !isPermissionGranted) {
      return;
    }
    const requests = reminderRequests(
      setting,
      { idPrefix: rhythmPrefix, content: config.content },
      notifications.SchedulableTriggerInputTypes,
    );
    await Promise.all(requests.map((request) => notifications.scheduleNotificationAsync(request)));
  };

  // Two overlapping cancel-then-schedule runs interleave, and can leave both rhythms scheduled or
  // neither; each call, the window's and the notice's too, waits for the one before it.
  const enqueue = createQueue();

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

  const applyDatedReminders: Reminders<Content>["applyDatedReminders"] = (
    dated,
    isPermissionGranted,
  ) =>
    enqueue(() =>
      replaceDatedReminders(
        notifications,
        {
          datedPrefix,
          isHeld: (identifier) => identifier.startsWith(rhythmPrefix) || identifier === noticeId,
        },
        { reminders: dated, isPermissionGranted },
      ),
    );

  const reminders: Reminders<Content> = {
    readReminderPermission,
    hasReminderPermission,
    requestReminderPermission,
    applyReminder,
    rescheduleStoredReminder,
    applyDatedReminders,
    useReminderPermission: createUseReminderPermission(readReminderPermission, config.onError),
  };

  const { trialNotice } = config;
  if (trialNotice === undefined) {
    return reminders;
  }

  return {
    ...reminders,
    applyTrialNotice: (call) =>
      enqueue(() => replaceTrialNotice(notifications, { noticeId, href: trialNotice.href }, call)),
  };
}
