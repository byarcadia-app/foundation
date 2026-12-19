import { useEffect } from "react";

import { reportError } from "#src/errors/report-error.ts";
import type { RemindersOnError } from "#src/errors/report-error.ts";

/** The slice of expo-notifications' `NotificationResponse` the tap reads. */
export type NotificationTapResponse = {
  actionIdentifier: string;
  notification: {
    date: number;
    request: { identifier: string; content: { data?: { url?: unknown } } };
  };
};

/** The calls the Package makes on the app's expo-notifications module to handle a tap. */
export type NotificationTapNotifications = {
  DEFAULT_ACTION_IDENTIFIER: string;
  /** `undefined` until the SDK knows, `null` while no one has tapped. */
  useLastNotificationResponse: () => NotificationTapResponse | null | undefined;
  clearLastNotificationResponse: () => void;
};

export type NotificationTapConfig<Href extends string> = {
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

export function createNotificationTap<Href extends string>(
  config: NotificationTapConfig<Href>,
): () => void {
  const { notifications } = config;

  // The factory's scope, not a ref: the response stays until the app navigates, and a remounted
  // layout would count the same tap again.
  let countedTap: string | null = null;

  return function useNotificationTap() {
    const response = notifications.useLastNotificationResponse();

    useEffect(() => {
      if (!response || response.actionIdentifier !== notifications.DEFAULT_ACTION_IDENTIFIER) {
        return;
      }

      const { identifier, content } = response.notification.request;
      const key = `${identifier}@${response.notification.date}`;
      if (countedTap !== key) {
        countedTap = key;
        try {
          config.onTap?.(identifier);
        } catch (cause) {
          reportError(config.onError, cause, "tap");
        }
      }

      // Compared, never followed: `data` is whatever was scheduled, and one address is the app's.
      if (content.data?.url !== config.href) {
        return;
      }

      // A tap that waits keeps its response, so the next mount after the gate opens navigates.
      if (!config.isGateOpen()) {
        return;
      }

      // Cleared first, or a remount would open the href again.
      notifications.clearLastNotificationResponse();
      config.navigate(config.href);
    }, [response]);
  };
}
