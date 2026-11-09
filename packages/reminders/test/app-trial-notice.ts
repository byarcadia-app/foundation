import { createTrialNotice } from "#src/index.ts";
import type { TrialNotice } from "#src/index.ts";

import { REMINDER_PREFIX } from "./app-reminders.ts";
import { createFakeNotifications, GRANTED } from "./fake-notifications.ts";
import type { FakeContent, FakeNotifications } from "./fake-notifications.ts";

export const TRIAL_PREFIX = "trial:";
export const TRIAL_HREF = "/(app)/(tabs)/settings";

type AppTrialNotice = TrialNotice<FakeContent> & { notifications: FakeNotifications };

/** An app's trial notice over a fake expo-notifications, landing on the settings tab. */
export function createAppTrialNotice({
  notifications = createFakeNotifications(GRANTED),
}: { notifications?: FakeNotifications } = {}): AppTrialNotice {
  const trialNotice = createTrialNotice({
    notifications,
    idPrefix: TRIAL_PREFIX,
    reminderIdPrefix: REMINDER_PREFIX,
    href: TRIAL_HREF,
  });
  return { ...trialNotice, notifications };
}
