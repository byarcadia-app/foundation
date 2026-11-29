import type { ReminderNotifications, ReminderTriggerTypes } from "./notifications.ts";
import type {
  TrialNoticeContent,
  TrialNoticeNotifications,
  TrialNoticeTriggerTypes,
} from "./trial-notice.ts";

/** iOS keeps an app's 64 soonest notifications and drops the rest. */
const IOS_SCHEDULED_LIMIT = 64;

/** One notification of the dated window: when it fires, and what it shows. */
export type DatedReminder<Content> = {
  date: Date;
  /** Passed to the SDK as it is: a `data.url` equal to the tap's `href` makes a tap open it. */
  content: Content;
};

/** The calls the dated window makes: the trial notice's, and the read of what is scheduled. */
type DatedNotifications<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
> = TrialNoticeNotifications<Content, Types> &
  Pick<ReminderNotifications<Content, ReminderTriggerTypes>, "getAllScheduledNotificationsAsync">;

/**
 * What the app computes the window from, read inside the call's own turn of the queue: the whole
 * window, or `null` for none. It returns the reminders, not a promise, so an async compute fails the
 * type check: its wait would hold every queued step behind it.
 */
export type DatedWindow<Content> = (permission: {
  isPermissionGranted: boolean;
}) => readonly DatedReminder<Content>[] | null;

/** The one writer of the dated window; `"replaced"` is a call a newer one replaced before its turn. */
export type ApplyDatedReminders<Content> = (
  compute: DatedWindow<Content>,
) => Promise<number | "replaced">;

/** Where the window's ids live, and which other ids the Package holds: the rhythm's and the notice's. */
type DatedIds = { datedPrefix: string; isHeld: (identifier: string) => boolean };

/** The factory's shared parts: its one queue, and the permission read without the dialog. */
type DatedContext = {
  enqueue: <Result>(step: () => Promise<Result>) => Promise<Result>;
  hasReminderPermission: () => Promise<boolean>;
};

export function createApplyDatedReminders<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
>(
  notifications: DatedNotifications<Content, Types>,
  ids: DatedIds,
  { enqueue, hasReminderPermission }: DatedContext,
): ApplyDatedReminders<Content> {
  // Each call states the whole window, so a step that a newer call follows in the queue would only
  // schedule a window the newer one cancels: it is skipped before it reads or writes anything.
  let latest = 0;
  return (compute) => {
    latest += 1;
    const call = latest;
    return enqueue(async () => {
      if (call !== latest) {
        return "replaced";
      }
      // Read in the step's own turn: a read outside the queue could land after a newer call's.
      const isPermissionGranted = await hasReminderPermission();
      const reminders = compute({ isPermissionGranted });
      return replaceDatedReminders(notifications, ids, { reminders, isPermissionGranted });
    });
  };
}

/**
 * Cancels every id under `datedPrefix`, then schedules one date trigger per reminder still ahead,
 * in date order, up to the limit less what the Package already holds. Resolves how many it
 * scheduled. Runs inside the queue.
 */
async function replaceDatedReminders<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
>(
  notifications: DatedNotifications<Content, Types>,
  { datedPrefix, isHeld }: DatedIds,
  {
    reminders,
    isPermissionGranted,
  }: { reminders: readonly DatedReminder<Content>[] | null; isPermissionGranted: boolean },
): Promise<number> {
  const scheduled = await notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(({ identifier }) => identifier.startsWith(datedPrefix))
      .map(({ identifier }) => notifications.cancelScheduledNotificationAsync(identifier)),
  );

  if (!reminders || !isPermissionGranted) {
    return 0;
  }

  const held = scheduled.filter(({ identifier }) => isHeld(identifier)).length;
  const now = Date.now();
  // A date that is not one compares false, so it is dropped.
  const ahead = reminders
    .filter(({ date }) => date.getTime() > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, Math.max(0, IOS_SCHEDULED_LIMIT - held));

  await Promise.all(
    ahead.map(({ date, content }, index) =>
      notifications.scheduleNotificationAsync({
        identifier: `${datedPrefix}${index}`,
        content,
        trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date },
      }),
    ),
  );
  return ahead.length;
}
