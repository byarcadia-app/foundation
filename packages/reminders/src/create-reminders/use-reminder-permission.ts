import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { reportError } from "#src/errors/report-error.ts";
import type { RemindersOnError } from "#src/errors/report-error.ts";
import type { ReminderPermission } from "#src/notifications/notifications.ts";

export type ReminderPermissionState = {
  /** `null` until the first read answers. */
  permission: ReminderPermission | null;
  /** Reads again, as after the app's own request, and returns what it read. */
  refresh: () => Promise<ReminderPermission>;
};

/** An unchanged answer keeps its identity, so an effect that depends on it runs on a change only. */
function keepIfUnchanged(
  current: ReminderPermission | null,
  next: ReminderPermission,
): ReminderPermission {
  return current?.granted === next.granted && current.canAskAgain === next.canAskAgain
    ? current
    : next;
}

export function createUseReminderPermission(
  readReminderPermission: () => Promise<ReminderPermission>,
  onError: RemindersOnError | undefined,
): () => ReminderPermissionState {
  return function useReminderPermission() {
    const [permission, setPermission] = useState<ReminderPermission | null>(null);

    const refresh = useCallback(async () => {
      const next = await readReminderPermission();
      setPermission((current) => keepIfUnchanged(current, next));
      return next;
    }, []);

    // The hook's own reads have no caller to reject to.
    const refreshQuietly = useCallback(() => {
      refresh().catch((cause: unknown) => {
        reportError(onError, cause, "readPermission");
      });
    }, [refresh]);

    // Read again on every return to the foreground: a grant made in Settings reaches the app then.
    useEffect(() => {
      refreshQuietly();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          refreshQuietly();
        }
      });
      return () => {
        subscription.remove();
      };
    }, [refreshQuietly]);

    return { permission, refresh };
  };
}
