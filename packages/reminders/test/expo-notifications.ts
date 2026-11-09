/*
 * The declarations of expo-notifications 57.0.24 that the Package calls, copied from its
 * `build/*.d.ts`; installing the SDK would bring all of `expo`. Types the Package never reads are cut,
 * and a notification's `data`, a record in the SDK, is cut to the `url` the Package reads.
 */
declare enum SchedulableTriggerInputTypes {
  CALENDAR = "calendar",
  DAILY = "daily",
  WEEKLY = "weekly",
  MONTHLY = "monthly",
  YEARLY = "yearly",
  DATE = "date",
  TIME_INTERVAL = "timeInterval",
}

type DailyTriggerInput = {
  type: SchedulableTriggerInputTypes.DAILY;
  channelId?: string;
  hour: number;
  minute: number;
};

type WeeklyTriggerInput = {
  type: SchedulableTriggerInputTypes.WEEKLY;
  channelId?: string;
  weekday: number;
  hour: number;
  minute: number;
};

type DateTriggerInput = {
  type: SchedulableTriggerInputTypes.DATE;
  date: Date | number;
  channelId?: string;
};

type TimeIntervalTriggerInput = {
  type: SchedulableTriggerInputTypes.TIME_INTERVAL;
  channelId?: string;
  repeats?: boolean;
  seconds: number;
};

type NotificationTriggerInput =
  | null
  | { channelId: string }
  | DailyTriggerInput
  | WeeklyTriggerInput
  | DateTriggerInput
  | TimeIntervalTriggerInput;

export type NotificationContentInput = {
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  data?: { url?: unknown };
  badge?: number;
  sound?: boolean | "default" | "defaultCritical" | "defaultRingtone" | (string & {});
  launchImageName?: string;
  vibrate?: number[];
};

type NotificationRequestInput = {
  identifier?: string;
  content: NotificationContentInput;
  trigger: NotificationTriggerInput;
};

type NotificationRequest = {
  identifier: string;
  content: NotificationContentInput;
  trigger: NotificationTriggerInput;
};

type NotificationPermissionsStatus = {
  status: "granted" | "undetermined" | "denied";
  expires: "never" | number;
  granted: boolean;
  canAskAgain: boolean;
  ios?: { status: number; allowsAlert: boolean | null };
};

declare function getPermissionsAsync(): Promise<NotificationPermissionsStatus>;
declare function requestPermissionsAsync(permissions?: {
  ios?: { allowAlert?: boolean; allowBadge?: boolean; allowSound?: boolean };
}): Promise<NotificationPermissionsStatus>;
declare function getAllScheduledNotificationsAsync(): Promise<NotificationRequest[]>;
declare function cancelScheduledNotificationAsync(identifier: string): Promise<void>;
declare function scheduleNotificationAsync(request: NotificationRequestInput): Promise<string>;
declare function setNotificationHandler(handler: null): void;

type NotificationResponse = {
  notification: {
    date: number;
    request: {
      identifier: string;
      content: { title: string | null; body: string | null; data: { url?: unknown } };
      trigger: unknown;
    };
  };
  actionIdentifier: string;
  userText?: string;
};

declare const DEFAULT_ACTION_IDENTIFIER: "expo.modules.notifications.actions.DEFAULT";
declare function useLastNotificationResponse(): NotificationResponse | null | undefined;
declare function clearLastNotificationResponse(): void;

/** `typeof Notifications` for `import * as Notifications from "expo-notifications"`. */
export type ExpoNotifications = {
  SchedulableTriggerInputTypes: typeof SchedulableTriggerInputTypes;
  getPermissionsAsync: typeof getPermissionsAsync;
  requestPermissionsAsync: typeof requestPermissionsAsync;
  getAllScheduledNotificationsAsync: typeof getAllScheduledNotificationsAsync;
  cancelScheduledNotificationAsync: typeof cancelScheduledNotificationAsync;
  scheduleNotificationAsync: typeof scheduleNotificationAsync;
  setNotificationHandler: typeof setNotificationHandler;
  DEFAULT_ACTION_IDENTIFIER: typeof DEFAULT_ACTION_IDENTIFIER;
  useLastNotificationResponse: typeof useLastNotificationResponse;
  clearLastNotificationResponse: typeof clearLastNotificationResponse;
};
