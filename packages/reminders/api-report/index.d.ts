import * as z from "zod/mini";
/** The permission as iOS reports it: granted, and whether iOS would still show its dialog. */
type ReminderPermission = {
  granted: boolean;
  canAskAgain: boolean;
};
/** The two trigger types a reminder uses, from expo-notifications' `SchedulableTriggerInputTypes`. */
type ReminderTriggerTypes = {
  readonly DAILY: string;
  readonly WEEKLY: string;
};
/** A daily trigger, or a weekly one whose `weekday` runs from 1 for Sunday to 7 for Saturday. */
type ReminderTrigger<Types extends ReminderTriggerTypes> = {
  type: Types["DAILY"];
  hour: number;
  minute: number;
} | {
  type: Types["WEEKLY"];
  weekday: number;
  hour: number;
  minute: number;
};
/** One reminder the Package schedules, named under the app's prefix. */
type ReminderRequest<Content, Types extends ReminderTriggerTypes> = {
  identifier: string;
  content: Content;
  trigger: ReminderTrigger<Types>;
};
/**
 * The calls the Package makes on the app's expo-notifications module, which the app passes in
 * whole. `Content` is the module's content input, so `content` is typed as the SDK types it.
 */
type ReminderNotifications<Content, Types extends ReminderTriggerTypes> = {
  SchedulableTriggerInputTypes: Types;
  getPermissionsAsync: () => Promise<ReminderPermission>;
  requestPermissionsAsync: () => Promise<ReminderPermission>;
  getAllScheduledNotificationsAsync: () => Promise<readonly {
    identifier: string;
  }[]>;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  scheduleNotificationAsync: (request: ReminderRequest<Content, NoInfer<Types>>) => Promise<string>;
};
/** The trigger type a trial notice uses, from expo-notifications' `SchedulableTriggerInputTypes`. */
type TrialNoticeTriggerTypes = {
  readonly DATE: string;
};
/** The one notice the Package schedules, on a date. */
type TrialNoticeRequest<Content, Types extends TrialNoticeTriggerTypes> = {
  identifier: string;
  content: Content;
  trigger: {
    type: Types["DATE"];
    date: Date;
  };
};
/** What a notice's content carries for the Package: the `data` its `url` goes into. */
type TrialNoticeContent = {
  data?: {
    url?: unknown;
  };
};
/**
 * The calls the Package makes on the app's expo-notifications module for the trial notice. `Content`
 * is the module's content input, which carries the `data` the tap reads the href from.
 */
type TrialNoticeNotifications<Content extends TrialNoticeContent, Types extends TrialNoticeTriggerTypes> = {
  SchedulableTriggerInputTypes: Types;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  scheduleNotificationAsync: (request: TrialNoticeRequest<Content, NoInfer<Types>>) => Promise<string>;
};
/** What the app says about its trial notice in the config of `createReminders`. */
type TrialNoticeSetting = {
  /** Where a tap on the notice lands; the notice carries it as `data.url`. */
  href: string;
};
type ApplyTrialNotice<Content> = {
  /** The end of the trial, as a `Date` or the ISO string a store reports; `null` is no trial. */
  trialEndsAt: Date | string | null;
  isPermissionGranted: boolean;
  /** What the notice shows; the Package adds the href to its `data`. */
  content: NoInfer<Content>;
};
/** One notification of the dated window: when it fires, and what it shows. */
type DatedReminder<Content> = {
  date: Date;
  /** Passed to the SDK as it is: a `data.url` equal to the tap's `href` makes a tap open it. */
  content: Content;
};
/**
 * What the app computes the window from, read inside the call's own turn of the queue: the whole
 * window, or `null` for none. It returns the reminders, not a promise, so an async compute fails the
 * type check: its wait would hold every queued step behind it.
 */
type DatedWindow<Content> = (permission: {
  isPermissionGranted: boolean;
}) => readonly DatedReminder<Content>[] | null;
/** The one writer of the dated window; `"replaced"` is a call a newer one replaced before its turn. */
type ApplyDatedReminders<Content> = (compute: DatedWindow<Content>) => Promise<number | "replaced">;
/** The four rhythms. `notNow` is an answer too: the person declined, and nothing is scheduled. */
export declare const REMINDER_CADENCES: readonly ["daily", "selectedDays", "weekly", "notNow"];
type ReminderCadence = (typeof REMINDER_CADENCES)[number];
/** The seven days, Monday first, as a week reads; iOS's Sunday-first numbering stays in the trigger. */
export declare const WEEKDAYS: readonly ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
type Weekday = (typeof WEEKDAYS)[number];
/**
 * Wall-clock local time, with no timezone: a trigger fires in the zone the device is in, so 20:00
 * stays 20:00 after a flight, and daylight saving needs no handling.
 */
type ReminderTime = {
  hour: number;
  minute: number;
};
/**
 * A rhythm with what it needs and nothing more: `daily` and `notNow` name no day, `selectedDays`
 * takes a set, and `weekly` one day, or `null` until the person picks one.
 */
type ReminderSetting = {
  cadence: "daily" | "notNow";
  time: ReminderTime;
} | {
  cadence: "selectedDays";
  time: ReminderTime;
  days: Weekday[];
} | {
  cadence: "weekly";
  time: ReminderTime;
  day: Weekday | null;
};
/** Whether the rhythm reminds on `weekday`; `null`, no answer yet, reminds on none. */
export declare function rhythmCovers(setting: ReminderSetting | null, weekday: Weekday): boolean;
/**
 * The rhythm with `weekday` added, still one rhythm: not now becomes a weekly rhythm on that day,
 * and two days become selected days, in `WEEKDAYS`' order.
 */
export declare function withWeekday(setting: ReminderSetting, weekday: Weekday): ReminderSetting;
/**
 * A time on today's date, for a time picker that takes a `Date`. Today's, since a fixed epoch date
 * would put a picker that grows a date column in 1970.
 */
export declare function reminderTimeToDate({ hour, minute }: ReminderTime): Date;
export declare function reminderTimeFromDate(date: Date): ReminderTime;
/** What a read or a callback nobody awaits was doing when it failed. */
type RemindersOperation = "readPermission" | "tap";
/** The app's reporter, such as Sentry's `captureException`; its shape is `error-reporting`'s. */
type RemindersOnError = (cause: unknown, context: {
  operation: RemindersOperation;
}) => void;
/** Where the app keeps the rhythm the person last agreed to; `null` is no rhythm. */
type ReminderStorage = {
  read: () => ReminderSetting | null;
  write: (setting: ReminderSetting | null) => void;
};
/** The rhythm's two writers, which exist only when the app has a rhythm. */
type Rhythm = {
  /** Stores the rhythm, cancels the rhythm's reminders, and schedules it with the permission. */
  applyReminder: (setting: ReminderSetting | null, isPermissionGranted: boolean) => Promise<void>;
  /** Schedules the stored rhythm again, with the permission it reads; for each launch. */
  rescheduleStoredReminder: () => Promise<void>;
};
type ReminderPermissionState = {
  /** `null` until the first read answers. */
  permission: ReminderPermission | null;
  /** Reads again, as after the app's own request, and returns what it read. */
  refresh: () => Promise<ReminderPermission>;
};
/** The config of an app with a rhythm. An app with only the dated window passes `DatedOnlyRemindersConfig`. */
type RemindersConfig<Content, Types extends ReminderTriggerTypes> = {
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
type DatedOnlyRemindersConfig<Content, Types extends ReminderTriggerTypes> = Omit<RemindersConfig<Content, Types>, "content" | "storage"> & {
  content?: undefined;
  storage?: undefined;
};
/**
 * What `createReminders` returns for a config with no rhythm. `Content` is the SDK's content input;
 * without it, `applyDatedReminders` takes no reminder.
 */
type DatedOnlyReminders<Content = never> = {
  /** What iOS reports; never shows its dialog. */
  readReminderPermission: () => Promise<ReminderPermission>;
  hasReminderPermission: () => Promise<boolean>;
  /** Shows iOS's dialog while iOS can still ask; call it on the person's tap only. */
  requestReminderPermission: () => Promise<boolean>;
  /**
   * The one writer of the dated window: in its turn it reads the permission, calls `compute` with
   * it and rewrites the window, resolving how many it scheduled. A call a newer one replaced before
   * its turn writes nothing and resolves `"replaced"`.
   */
  applyDatedReminders: ApplyDatedReminders<Content>;
  /** The permission, read on mount and on every return to the foreground. */
  useReminderPermission: () => ReminderPermissionState;
};
/** `Content` is the SDK's content input; without it, `applyDatedReminders` takes no reminder. */
type Reminders<Content = never> = DatedOnlyReminders<Content> & Rhythm;
/** What `createReminders` returns when the config has `trialNotice`. */
type RemindersWithTrialNotice<Content> = Reminders<Content> & {
  /**
   * The one writer of the trial notice. Each call states the whole truth, so it cancels the notice
   * first and schedules one only for a date still ahead and with the permission.
   */
  applyTrialNotice: (call: ApplyTrialNotice<Content>) => Promise<void>;
};
/** What `createReminders` returns when the config has `trialNotice` and no rhythm. */
type DatedOnlyRemindersWithTrialNotice<Content> = DatedOnlyReminders<Content> & Pick<RemindersWithTrialNotice<Content>, "applyTrialNotice">;
/** The module's calls for the trial notice and the dated window, which every config needs. */
type DateTriggerModule<Content extends TrialNoticeContent, Types extends TrialNoticeTriggerTypes> = {
  notifications: TrialNoticeNotifications<Content, Types>;
};
export declare function createReminders<Content extends TrialNoticeContent, Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes>(config: RemindersConfig<Content, Types> & DateTriggerModule<Content, Types> & {
  trialNotice: TrialNoticeSetting;
}): RemindersWithTrialNotice<Content>;
export declare function createReminders<Content extends TrialNoticeContent, Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes>(config: DatedOnlyRemindersConfig<Content, Types> & DateTriggerModule<Content, Types> & {
  trialNotice: TrialNoticeSetting;
}): DatedOnlyRemindersWithTrialNotice<Content>;
export declare function createReminders<Content extends TrialNoticeContent, Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes>(config: DatedOnlyRemindersConfig<Content, Types> & DateTriggerModule<Content, Types> & {
  trialNotice?: undefined;
}): DatedOnlyReminders<Content>;
export declare function createReminders<Content extends TrialNoticeContent, Types extends ReminderTriggerTypes & TrialNoticeTriggerTypes>(config: RemindersConfig<Content, Types> & DateTriggerModule<Content, Types> & {
  trialNotice?: undefined;
}): Reminders<Content>;
/**
 * A stored rhythm, for the app's storage registry. Its input type is the setting too, so a write
 * through `@byarcadia-app/storage` takes a `ReminderSetting` and nothing else.
 */
export declare const reminderSettingSchema: z.ZodMiniType<ReminderSetting, ReminderSetting>;
/** The slice of expo-notifications' `NotificationResponse` the tap reads. */
type NotificationTapResponse = {
  actionIdentifier: string;
  notification: {
    date: number;
    request: {
      identifier: string;
      content: {
        data?: {
          url?: unknown;
        };
      };
    };
  };
};
/** The calls the Package makes on the app's expo-notifications module to handle a tap. */
type NotificationTapNotifications = {
  DEFAULT_ACTION_IDENTIFIER: string;
  /** `undefined` until the SDK knows, `null` while no one has tapped. */
  useLastNotificationResponse: () => NotificationTapResponse | null | undefined;
  clearLastNotificationResponse: () => void;
};
type NotificationTapConfig<Href extends string> = {
  /** The app's module: `import * as Notifications from "expo-notifications"`. */
  notifications: NotificationTapNotifications;
  /** The one address a tap may open, such as the settings route. */
  href: Href;
  /** Whether the app's first-run gate is open; read when a tap arrives, never cached. */
  isGateOpen: () => boolean;
  /** Opens `href`, such as the app's expo-router `router.navigate`. */
  navigate: (href: Href) => void;
  /** Called once per tap with the notification's identifier, for the app's tracking. */
  onTap?: (identifier: string) => void;
  /**
   * Called when `onTap` throws, which never stops the tap from opening `href`. Without it, or when
   * it throws, a later task rethrows the error.
   */
  onError?: RemindersOnError;
};
export declare function createNotificationTap<Href extends string>(config: NotificationTapConfig<Href>): () => void;
export type { ApplyTrialNotice, DatedOnlyReminders, DatedOnlyRemindersConfig, DatedOnlyRemindersWithTrialNotice, DatedReminder, DatedWindow, NotificationTapConfig, NotificationTapNotifications, NotificationTapResponse, ReminderCadence, ReminderNotifications, ReminderPermission, ReminderPermissionState, ReminderRequest, ReminderSetting, ReminderStorage, ReminderTime, ReminderTrigger, ReminderTriggerTypes, Reminders, RemindersConfig, RemindersOnError, RemindersOperation, RemindersWithTrialNotice, TrialNoticeContent, TrialNoticeNotifications, TrialNoticeRequest, TrialNoticeSetting, TrialNoticeTriggerTypes, Weekday };