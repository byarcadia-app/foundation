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

export type TrialNoticeConfig<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
> = {
  /** The app's module: `import * as Notifications from "expo-notifications"`. */
  notifications: TrialNoticeNotifications<Content, Types>;
  /** Names the notice, as `<idPrefix>end`, which must not start with `reminderIdPrefix`. */
  idPrefix: string;
  /** The `idPrefix` the app gives `createReminders`, whose cancel reaches every id under it. */
  reminderIdPrefix: string;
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

export type TrialNotice<Content> = {
  /**
   * The one writer of the trial notice. Each call states the whole truth, so it cancels the notice
   * first and schedules one only for a date still ahead and with the permission.
   */
  applyTrialNotice: (call: ApplyTrialNotice<Content>) => Promise<void>;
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

export function createTrialNotice<
  Content extends TrialNoticeContent,
  Types extends TrialNoticeTriggerTypes,
>(config: TrialNoticeConfig<Content, Types>): TrialNotice<Content> {
  const { notifications } = config;
  if (config.idPrefix === "") {
    throw new Error(
      "createTrialNotice needs a non-empty idPrefix: the notice's id would be a bare `end`, which the app's other notifications could share.",
    );
  }
  const noticeId = `${config.idPrefix}end`;
  // The reminders' cancel reaches every id under their prefix; the notice must not be one.
  if (noticeId.startsWith(config.reminderIdPrefix)) {
    throw new Error(
      `createTrialNotice needs an idPrefix apart from reminderIdPrefix: "${noticeId}" starts with "${config.reminderIdPrefix}", so the reminders' cancel would take the notice.`,
    );
  }

  const replaceNotice = async ({
    trialEndsAt,
    isPermissionGranted,
    content,
  }: ApplyTrialNotice<Content>) => {
    await notifications.cancelScheduledNotificationAsync(noticeId);

    const date = trialEndsAt === null ? null : trialNoticeDate(new Date(trialEndsAt));
    // A date that is not one compares false, so it schedules nothing.
    if (date === null || !isPermissionGranted || !(date.getTime() > Date.now())) {
      return;
    }

    await notifications.scheduleNotificationAsync({
      identifier: noticeId,
      content: { ...content, data: { ...content.data, url: config.href } },
      trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  };

  // A stale call's schedule can land after a newer call's cancel; each call waits for the one before.
  let pending: Promise<void> = Promise.resolve();

  const applyTrialNotice: TrialNotice<Content>["applyTrialNotice"] = (call) => {
    const run = pending.then(() => replaceNotice(call));
    // The chain outlives a rejection, which the caller still receives.
    pending = run.catch(() => undefined);
    return run;
  };

  return { applyTrialNotice };
}
