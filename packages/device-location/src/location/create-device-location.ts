import { permissionOf } from "#src/access/permission.ts";
import type { LocationPermission } from "#src/access/permission.ts";
import { createReportOnce } from "#src/errors/report-error.ts";
import type { DeviceLocationOnError } from "#src/errors/report-error.ts";
import { createUseLocationPermission } from "#src/permission-state/use-location-permission.ts";
import type { LocationPermissionState } from "#src/permission-state/use-location-permission.ts";

import type { LocationModule } from "./location-module.ts";

export type DeviceLocationConfig = {
  /** The app's module: `import * as Location from "expo-location"`. */
  location: LocationModule;
  /**
   * Called for a read nobody awaits: `useLocationPermission`'s read on mount and on a return to the
   * foreground, once for each operation. A promise the app holds rejects to the app and never
   * reaches this.
   */
  onError?: DeviceLocationOnError;
};

/** One reading: the position, or no permission before, during or right after it. */
export type PositionReading =
  | { status: "read"; latitude: number; longitude: number }
  | { status: "noPermission" };

export type DeviceLocation = {
  /** The permission as the system reports it now; never cached, since Settings can change it. */
  readLocationPermission: () => Promise<LocationPermission>;
  /**
   * Shows the system dialog, so call it only from a person's tap. Without one, as when the
   * permission is granted or the system no longer asks, it resolves the permission as it stands.
   */
  requestLocationPermission: () => Promise<LocationPermission>;
  /**
   * One approximate reading, only with the permission. `timeoutMs` bounds all of it, the permission
   * reads included. Rejects when it passes, the phone has no position, or the permission would not read.
   */
  readPosition: (options: { timeoutMs: number }) => Promise<PositionReading>;
  /** The permission, read on mount and on every return to the foreground. */
  useLocationPermission: () => LocationPermissionState;
};

const NO_PERMISSION: PositionReading = { status: "noPermission" };

/** A reading that never settles, such as one with no fix or no permission answer, must not hold the next one back. */
function withTimeout<T>(reading: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`The reading timed out after ${timeoutMs} ms`));
    }, timeoutMs);
    reading.then(resolve, reject).finally(() => {
      clearTimeout(timer);
    });
  });
}

/** Reading the phone's location over the app's own expo-location module. */
export function createDeviceLocation(config: DeviceLocationConfig): DeviceLocation {
  const { location } = config;
  const reportOnce = createReportOnce(config.onError);

  const readLocationPermission: DeviceLocation["readLocationPermission"] = async () =>
    permissionOf(await location.getForegroundPermissionsAsync());

  const requestLocationPermission: DeviceLocation["requestLocationPermission"] = async () => {
    const current = await location.getForegroundPermissionsAsync();
    // iOS shows no dialog then, and a request would return the old answer without asking.
    if (current.granted || !current.canAskAgain) {
      return permissionOf(current);
    }
    return permissionOf(await location.requestForegroundPermissionsAsync());
  };

  const readPositionUnbounded = async (): Promise<PositionReading> => {
    if ((await readLocationPermission()) !== "granted") {
      return NO_PERMISSION;
    }
    let coords: { latitude: number; longitude: number };
    try {
      ({ coords } = await location.getCurrentPositionAsync({ accuracy: location.Accuracy.Low }));
    } catch (cause) {
      // A reading refused because the permission just went is no failure.
      const permission = await readLocationPermission().catch(() => null);
      if (permission !== null && permission !== "granted") {
        return NO_PERMISSION;
      }
      throw cause;
    }
    // The permission can go while a reading runs: a late position must not outlive it.
    if ((await readLocationPermission()) !== "granted") {
      return NO_PERMISSION;
    }
    return { status: "read", latitude: coords.latitude, longitude: coords.longitude };
  };

  // The timeout bounds the whole of it: a permission read that never answers holds it as a position would.
  const readPosition: DeviceLocation["readPosition"] = ({ timeoutMs }) =>
    withTimeout(readPositionUnbounded(), timeoutMs);

  return {
    readLocationPermission,
    requestLocationPermission,
    readPosition,
    useLocationPermission: createUseLocationPermission(readLocationPermission, (cause) => {
      reportOnce(cause, "readPermission");
    }),
  };
}
