import { useSyncExternalStore } from "react";

import type { NotificationTapNotifications, NotificationTapResponse } from "#src/index.ts";

export const DEFAULT_ACTION = "expo.modules.notifications.actions.DEFAULT";

export type FakeTapNotifications = NotificationTapNotifications & {
  /** The person taps a notification: what `useLastNotificationResponse` returns from now on. */
  tap: (response: NotificationTapResponse) => void;
  /** How many times the response was cleared. */
  cleared: number;
};

/** The response of a tap on `identifier`, delivered at `date`, carrying `data`. */
export function tapResponse(
  identifier: string,
  {
    date = 1,
    data,
    actionIdentifier = DEFAULT_ACTION,
  }: Partial<{
    date: number;
    data: { url?: unknown };
    actionIdentifier: string;
  }> = {},
): NotificationTapResponse {
  return {
    actionIdentifier,
    notification: { date, request: { identifier, content: data === undefined ? {} : { data } } },
  };
}

/** expo-notifications' last response: `undefined` until it knows, then `null` or the tap, as a hook. */
export function createFakeTapNotifications(): FakeTapNotifications {
  let last: NotificationTapResponse | null | undefined = null;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const fake: FakeTapNotifications = {
    DEFAULT_ACTION_IDENTIFIER: DEFAULT_ACTION,
    cleared: 0,
    useLastNotificationResponse: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        () => last,
      ),
    clearLastNotificationResponse: () => {
      fake.cleared += 1;
      last = null;
      emit();
    },
    tap: (response) => {
      last = response;
      emit();
    },
  };
  return fake;
}
