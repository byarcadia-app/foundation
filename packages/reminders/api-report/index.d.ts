import * as z from "zod/mini";
//#region src/notifications.d.ts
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
//#endregion
//#region src/reminder.d.ts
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
//#endregion
//#region src/use-reminder-permission.d.ts
type ReminderPermissionState = {
  /** `null` until the first read answers. */
  permission: ReminderPermission | null;
  /** Reads again, as after the app's own request, and returns what it read. */
  refresh: () => Promise<ReminderPermission>;
};
//#endregion
//#region src/create-reminders.d.ts
/** Where the app keeps the rhythm the person last agreed to; `null` is no rhythm. */
type ReminderStorage = {
  read: () => ReminderSetting | null;
  write: (setting: ReminderSetting | null) => void;
};
type RemindersConfig<Content, Types extends ReminderTriggerTypes> = {
  /** The app's module: `import * as Notifications from "expo-notifications"`. */
  notifications: ReminderNotifications<Content, Types>;
  /** Names every reminder, and the cancel reaches only names under it. */
  idPrefix: string;
  /** What the notification on `weekday` shows, read each time a rhythm is scheduled. */
  content: (weekday: Weekday) => NoInfer<Content>;
  storage: ReminderStorage;
};
type Reminders = {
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
export declare function createReminders<Content, Types extends ReminderTriggerTypes>(config: RemindersConfig<Content, Types>): Reminders;
//#endregion
//#region src/schema.d.ts
/**
 * A stored rhythm, for the app's storage registry. Its input type is the setting too, so a write
 * through `@byarcadia-app/storage` takes a `ReminderSetting` and nothing else.
 */
export declare const reminderSettingSchema: z.ZodMiniType<ReminderSetting, ReminderSetting>;
//#endregion
export type { ReminderCadence, ReminderNotifications, ReminderPermission, ReminderPermissionState, ReminderRequest, ReminderSetting, ReminderStorage, ReminderTime, ReminderTrigger, ReminderTriggerTypes, Reminders, RemindersConfig, Weekday };