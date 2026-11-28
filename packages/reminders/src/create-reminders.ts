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
import { createRhythm } from "./rhythm.ts";
import type { Rhythm } from "./rhythm.ts";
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

/** The config of an app with a rhythm. An app with only the dated window passes `DatedOnlyRemindersConfig`. */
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

/** The config of an app with only the dated window: no rhythm, so no `content` and no `storage`. */
export type DatedOnlyRemindersConfig<Content, Types extends ReminderTriggerTypes> = Omit<
  RemindersConfig<Content, Types>,
  "content" | "storage"
> & {
  content?: undefined;
  storage?: undefined;
};

/**
 * What `createReminders` returns for a config with no rhythm. `Content` is the SDK's content input;
 * without it, `applyDatedReminders` takes no reminder.
 */
export type DatedOnlyReminders<Content = never> = {
  /** What iOS reports; never shows its dialog. */
  readReminderPermission: () => Promise<ReminderPermission>;
  hasReminderPermission: () => Promise<boolean>;
  /** Shows iOS's dialog while iOS can still ask; call it on the person's tap only. */
  requestReminderPermission: () => Promise<boolean>;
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

/** `Content` is the SDK's content input; without it, `applyDatedReminders` takes no reminder. */
export type Reminders<Content = never> = DatedOnlyReminders<Content> & {
  /** Stores the rhythm, cancels the rhythm's reminders, and schedules it with the permission. */
  applyReminder: (setting: ReminderSetting | null, isPermissionGranted: boolean) => Promise<void>;
  /** Schedules the stored rhythm again, with the permission it reads; for each launch. */
  rescheduleStoredReminder: () => Promise<void>;
};

/** What `createReminders` returns when the config has `trialNotice`. */
export type RemindersWithTrialNotice<Content> = Reminders<Content> & {
  /**
   * The one writer of the trial notice. Each call states the whole truth, so it cancels the notice
   * first and schedules one only for a date still ahead and with the permission.
   */
  applyTrialNotice: (call: ApplyTrialNotice<Content>) => Promise<void>;
};

/** What `createReminders` returns when the config has `trialNotice` and no rhythm. */
export type DatedOnlyRemindersWithTrialNotice<Content> = DatedOnlyReminders<Content> &
  Pick<RemindersWithTrialNotice<Content>, "applyTrialNotice">;

/** The module's calls for the trial notice and the dated window, which every config needs. */
type DateTriggerModule<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
> = {
  notifications: TrialNoticeNotifications<Content, Types>;
};

// A call that matches no overload is typed by the first and reported against the last, so both are
// a rhythm's: a mistyped rhythm keeps its writers and its error names the rhythm's config.
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: RemindersConfig<Content, Types> &
    DateTriggerModule<Content, Types> & { trialNotice: TrialNoticeSetting },
): RemindersWithTrialNotice<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: DatedOnlyRemindersConfig<Content, Types> &
    DateTriggerModule<Content, Types> & { trialNotice: TrialNoticeSetting },
): DatedOnlyRemindersWithTrialNotice<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: DatedOnlyRemindersConfig<Content, Types> &
    DateTriggerModule<Content, Types> & { trialNotice?: undefined },
): DatedOnlyReminders<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: RemindersConfig<Content, Types> &
    DateTriggerModule<Content, Types> & { trialNotice?: undefined },
): Reminders<Content>;
export function createReminders<
  Content extends TrialNoticeContent,
  Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes,
>(
  config: (RemindersConfig<Content, Types> | DatedOnlyRemindersConfig<Content, Types>) &
    DateTriggerModule<Content, Types>,
):
  | DatedOnlyReminders<Content>
  | DatedOnlyRemindersWithTrialNotice<Content>
  | Reminders<Content>
  | RemindersWithTrialNotice<Content> {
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
  const readReminderPermission: DatedOnlyReminders["readReminderPermission"] = async () => {
    const { granted, canAskAgain } = await notifications.getPermissionsAsync();
    return { granted, canAskAgain };
  };

  const hasReminderPermission: DatedOnlyReminders["hasReminderPermission"] = async () => {
    const { granted } = await readReminderPermission();
    return granted;
  };

  const requestReminderPermission: DatedOnlyReminders["requestReminderPermission"] = async () => {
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

  // Two overlapping cancel-then-schedule runs interleave, and can leave both rhythms scheduled or
  // neither; each call, the window's and the notice's too, waits for the one before it.
  const enqueue = createQueue();

  // A config with no rhythm gets no rhythm's writers: the type has none, and neither has the object.
  const rhythm: Rhythm | undefined =
    config.storage === undefined
      ? undefined
      : createRhythm(
          notifications,
          { rhythmPrefix, content: config.content, storage: config.storage },
          { enqueue, hasReminderPermission },
        );

  const applyDatedReminders: DatedOnlyReminders<Content>["applyDatedReminders"] = (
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

  const reminders: DatedOnlyReminders<Content> = {
    readReminderPermission,
    hasReminderPermission,
    requestReminderPermission,
    ...rhythm,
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
