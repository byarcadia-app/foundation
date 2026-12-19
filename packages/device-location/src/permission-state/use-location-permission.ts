import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import type { LocationPermission } from "#src/access/permission.ts";

import { createLatestRead } from "./create-latest-read.ts";

export type LocationPermissionState = {
  /** `null` until the first read answers. */
  permission: LocationPermission | null;
  /** Reads again, as after the app's own request, and returns what it read. */
  refresh: () => Promise<LocationPermission>;
};

/**
 * A hook over `readLocationPermission`. Its own reads have no caller to reject to, so a failing one
 * goes to `reportRead`.
 */
export function createUseLocationPermission(
  readLocationPermission: () => Promise<LocationPermission>,
  reportRead: (cause: unknown) => void,
): () => LocationPermissionState {
  return function useLocationPermission() {
    const [permission, setPermission] = useState<LocationPermission | null>(null);

    // Only the latest read sets the state: an older one can answer after a change in Settings.
    const [refresh] = useState(() => createLatestRead(readLocationPermission, setPermission));

    const refreshQuietly = useCallback(() => {
      refresh().catch(reportRead);
    }, [refresh]);

    // Read again on every return to the foreground: a change made in Settings reaches the app then.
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
