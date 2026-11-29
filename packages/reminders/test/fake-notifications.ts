import type {
  ReminderNotifications,
  ReminderPermission,
  ReminderRequest,
  TrialNoticeNotifications,
  TrialNoticeRequest,
} from "#src/index.ts";

/** What a fake notification shows: a body, and the data it carries. */
export type FakeContent = { body: string; data?: { url?: unknown; plan?: string } };

/** The trigger types, spelled as expo-notifications' `SchedulableTriggerInputTypes` spells them. */
export const TRIGGER_TYPES = { DAILY: "daily", WEEKLY: "weekly", DATE: "date" } as const;

export type FakeRequest =
  | ReminderRequest<FakeContent, typeof TRIGGER_TYPES>
  | TrialNoticeRequest<FakeContent, typeof TRIGGER_TYPES>;

export type FakeNotifications = ReminderNotifications<FakeContent, typeof TRIGGER_TYPES> &
  TrialNoticeNotifications<FakeContent, typeof TRIGGER_TYPES> & {
    /** One call for a reminder's request and a notice's alike. */
    scheduleNotificationAsync: (request: FakeRequest) => Promise<string>;
    /** What iOS has scheduled, in the order it was scheduled. */
    scheduled: FakeRequest[];
    /** What iOS reports, until the person answers its dialog. */
    permission: ReminderPermission;
    /** What the person answers iOS's dialog. */
    answer: boolean;
    /** How many times the dialog was shown. */
    dialogs: number;
  };

/**
 * expo-notifications on a device: each call answers on a later microtask, as a native call does,
 * and a request under a scheduled identifier replaces it.
 */
export function createFakeNotifications(permission: ReminderPermission): FakeNotifications {
  const fake: FakeNotifications = {
    SchedulableTriggerInputTypes: TRIGGER_TYPES,
    scheduled: [],
    permission,
    answer: true,
    dialogs: 0,
    getPermissionsAsync: async () => ({ ...fake.permission }),
    requestPermissionsAsync: async () => {
      fake.dialogs += 1;
      // iOS shows its dialog once: after an answer it reports that answer and never asks again.
      fake.permission = { granted: fake.answer, canAskAgain: false };
      return { ...fake.permission };
    },
    getAllScheduledNotificationsAsync: async () =>
      fake.scheduled.map((request) => ({ ...request })),
    cancelScheduledNotificationAsync: async (identifier) => {
      fake.scheduled = fake.scheduled.filter((request) => request.identifier !== identifier);
    },
    scheduleNotificationAsync: async (request) => {
      fake.scheduled = [
        ...fake.scheduled.filter((scheduled) => scheduled.identifier !== request.identifier),
        request,
      ];
      return request.identifier;
    },
  };
  return fake;
}

export const GRANTED: ReminderPermission = { granted: true, canAskAgain: false };
export const UNDECIDED: ReminderPermission = { granted: false, canAskAgain: true };
export const DENIED: ReminderPermission = { granted: false, canAskAgain: false };

/** Every cancel and schedule the fake receives, in the order it receives them. */
export function recordWrites(notifications: FakeNotifications): string[] {
  const calls: string[] = [];
  const cancel = notifications.cancelScheduledNotificationAsync;
  const schedule = notifications.scheduleNotificationAsync;
  notifications.cancelScheduledNotificationAsync = async (identifier) => {
    calls.push(`cancel ${identifier}`);
    return cancel(identifier);
  };
  notifications.scheduleNotificationAsync = async (request) => {
    calls.push(`schedule ${request.identifier}`);
    return schedule(request);
  };
  return calls;
}
