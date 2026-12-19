export { createReminders } from "./create-reminders/create-reminders.ts";
export type {
  DatedOnlyReminders,
  DatedOnlyRemindersConfig,
  DatedOnlyRemindersWithTrialNotice,
  Reminders,
  RemindersConfig,
  RemindersWithTrialNotice,
} from "./create-reminders/create-reminders.ts";
export type { ReminderStorage } from "./rhythm/rhythm.ts";

export type {
  ReminderNotifications,
  ReminderPermission,
  ReminderRequest,
  ReminderTrigger,
  ReminderTriggerTypes,
} from "./notifications/notifications.ts";

export type { RemindersOnError, RemindersOperation } from "./errors/report-error.ts";

export type { ReminderPermissionState } from "./create-reminders/use-reminder-permission.ts";

export type { DatedReminder, DatedWindow } from "./dated-reminders/dated-reminders.ts";

export {
  REMINDER_CADENCES,
  reminderTimeFromDate,
  reminderTimeToDate,
  rhythmCovers,
  WEEKDAYS,
  withWeekday,
} from "./rhythm/reminder.ts";
export type { ReminderCadence, ReminderSetting, ReminderTime, Weekday } from "./rhythm/reminder.ts";

export { reminderSettingSchema } from "./rhythm/schema.ts";

export { createNotificationTap } from "./notification-tap/notification-tap.ts";
export type {
  NotificationTapConfig,
  NotificationTapNotifications,
  NotificationTapResponse,
} from "./notification-tap/notification-tap.ts";

export type {
  ApplyTrialNotice,
  TrialNoticeContent,
  TrialNoticeNotifications,
  TrialNoticeRequest,
  TrialNoticeSetting,
  TrialNoticeTriggerTypes,
} from "./trial-notice/trial-notice.ts";
