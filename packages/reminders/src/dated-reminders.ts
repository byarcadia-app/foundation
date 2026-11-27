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

/** Where the window's ids live, and which other ids the Package holds: the rhythm's and the notice's. */
type DatedIds = { datedPrefix: string; isHeld: (identifier: string) => boolean };

/**
 * Cancels every id under `datedPrefix`, then schedules one date trigger per reminder still ahead,
 * in date order, up to the limit less what the Package already holds. Resolves how many it
 * scheduled. Runs inside the queue.
 */
export async function replaceDatedReminders<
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
