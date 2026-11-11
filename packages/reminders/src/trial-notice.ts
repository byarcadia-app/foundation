const DAY_MS = 24 * 60 * 60 * 1000;
const NIGHT_STARTS_AT = 22;
const NIGHT_ENDS_AT = 8;
const EVENING_HOUR = 20;

/** The trigger type a trial notice uses, from expo-notifications' `SchedulableTriggerInputTypes`. */
export type TrialNoticeTriggerTypes = { readonly DATE: string };

/** The one notice the Package schedules, on a date. */
export type TrialNoticeRequest<Content, Types extends TrialNoticeTriggerTypes> = {
  identifier: string;
  content: Content;
  trigger: { type: Types["DATE"]; date: Date };
};

/** What a notice's content carries for the Package: the `data` its `url` goes into. */
export type TrialNoticeContent = { data?: { url?: unknown } };

/**
 * The calls the Package makes on the app's expo-notifications module for the trial notice. `Content`
 * is the module's content input, which carries the `data` the tap reads the href from.
 */
export type TrialNoticeNotifications<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
> = {
  SchedulableTriggerInputTypes: Types;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  scheduleNotificationAsync: (
    request: TrialNoticeRequest<Content, NoInfer<Types>>,
  ) => Promise<string>;
};

/** What the app says about its trial notice in the config of `createReminders`. */
export type TrialNoticeSetting = {
  /** Where a tap on the notice lands; the notice carries it as `data.url`. */
  href: string;
};

export type ApplyTrialNotice<Content> = {
  /** The end of the trial, as a `Date` or the ISO string a store reports; `null` is no trial. */
  trialEndsAt: Date | string | null;
  isPermissionGranted: boolean;
  /** What the notice shows; the Package adds the href to its `data`. */
  content: NoInfer<Content>;
};

/**
 * A day before the trial ends; a time between 22:00 and 8:00 moves back to 20:00 the evening
 * before — earlier, never later, so the notice always lands at least a day before the charge.
 */
export function trialNoticeDate(trialEndsAt: Date): Date {
  const date = new Date(trialEndsAt.getTime() - DAY_MS);
  const hour = date.getHours();

  if (hour >= NIGHT_STARTS_AT || hour < NIGHT_ENDS_AT) {
    if (hour < NIGHT_ENDS_AT) {
      date.setDate(date.getDate() - 1);
    }
    date.setHours(EVENING_HOUR, 0, 0, 0);
  }

  return date;
}

/**
 * Cancels the notice, then schedules one only for a date still ahead and with the permission: each
 * call states the whole truth. Runs inside the queue.
 */
export async function replaceTrialNotice<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
>(
  notifications: TrialNoticeNotifications<Content, Types>,
  { noticeId, href }: { noticeId: string; href: string },
  { trialEndsAt, isPermissionGranted, content }: ApplyTrialNotice<Content>,
): Promise<void> {
  await notifications.cancelScheduledNotificationAsync(noticeId);

  const date = trialEndsAt === null ? null : trialNoticeDate(new Date(trialEndsAt));
  // A date that is not one compares false, so it schedules nothing.
  if (date === null || !isPermissionGranted || !(date.getTime() > Date.now())) {
    return;
  }

  await notifications.scheduleNotificationAsync({
    identifier: noticeId,
    content: { ...content, data: { ...content.data, url: href } },
    trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date },
  });
}
