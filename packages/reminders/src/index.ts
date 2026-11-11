export { createReminders } from "./create-reminders.ts";
export type { Reminders, RemindersConfig, ReminderStorage } from "./create-reminders.ts";

export type {
  ReminderNotifications,
  ReminderPermission,
  ReminderRequest,
  ReminderTrigger,
  ReminderTriggerTypes,
} from "./notifications.ts";

export type { RemindersOnError, RemindersOperation } from "./report-error.ts";

export type { ReminderPermissionState } from "./use-reminder-permission.ts";

export {
  REMINDER_CADENCES,
  reminderTimeFromDate,
  reminderTimeToDate,
  rhythmCovers,
  WEEKDAYS,
  withWeekday,
} from "./reminder.ts";
export type { ReminderCadence, ReminderSetting, ReminderTime, Weekday } from "./reminder.ts";

export { reminderSettingSchema } from "./schema.ts";

export { createNotificationTap } from "./notification-tap.ts";
export type {
  NotificationTapConfig,
  NotificationTapNotifications,
  NotificationTapResponse,
} from "./notification-tap.ts";

export { createTrialNotice } from "./trial-notice.ts";
export type {
  ApplyTrialNotice,
  TrialNotice,
  TrialNoticeConfig,
  TrialNoticeContent,
  TrialNoticeNotifications,
  TrialNoticeRequest,
  TrialNoticeTriggerTypes,
} from "./trial-notice.ts";
