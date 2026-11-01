import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import type { ReminderPermission } from "./notifications.ts";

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
): () => ReminderPermissionState {
  return function useReminderPermission() {
    const [permission, setPermission] = useState<ReminderPermission | null>(null);

    const refresh = useCallback(async () => {
      const next = await readReminderPermission();
      setPermission((current) => keepIfUnchanged(current, next));
      return next;
    }, []);

    // Read again on every return to the foreground: a grant made in Settings reaches the app then.
    useEffect(() => {
      void refresh();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          void refresh();
        }
      });
      return () => {
        subscription.remove();
      };
    }, [refresh]);

    return { permission, refresh };
  };
}
