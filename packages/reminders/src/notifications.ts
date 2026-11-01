/** The permission as iOS reports it: granted, and whether iOS would still show its dialog. */
export type ReminderPermission = { granted: boolean; canAskAgain: boolean };

/** The two trigger types a reminder uses, from expo-notifications' `SchedulableTriggerInputTypes`. */
export type ReminderTriggerTypes = { readonly DAILY: string; readonly WEEKLY: string };

/** A daily trigger, or a weekly one whose `weekday` runs from 1 for Sunday to 7 for Saturday. */
export type ReminderTrigger<Types extends ReminderTriggerTypes> =
  | { type: Types["DAILY"]; hour: number; minute: number }
  | { type: Types["WEEKLY"]; weekday: number; hour: number; minute: number };

/** One reminder the Package schedules, named under the app's prefix. */
export type ReminderRequest<Content, Types extends ReminderTriggerTypes> = {
  identifier: string;
  content: Content;
  trigger: ReminderTrigger<Types>;
};

/**
 * The calls the Package makes on the app's expo-notifications module, which the app passes in
 * whole. `Content` is the module's content input, so `content` is typed as the SDK types it.
 */
export type ReminderNotifications<Content, Types extends ReminderTriggerTypes> = {
  SchedulableTriggerInputTypes: Types;
  getPermissionsAsync: () => Promise<ReminderPermission>;
  requestPermissionsAsync: () => Promise<ReminderPermission>;
  getAllScheduledNotificationsAsync: () => Promise<readonly { identifier: string }[]>;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  scheduleNotificationAsync: (request: ReminderRequest<Content, NoInfer<Types>>) => Promise<string>;
};
