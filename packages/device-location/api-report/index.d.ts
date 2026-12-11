import { n as LocationPermissionResponse, t as LocationModule } from "./location-module-ld4FczlT.js";
/**
 * What the person has allowed. Denied and Restricted are one state: the system reports both as
 * denied. An Allow Once that has expired is back to `notAsked`.
 */
type LocationPermission = "notAsked" | "granted" | "denied";
/** What a read nobody awaits was doing when it failed. */
type DeviceLocationOperation = "readPermission";
/** The app's reporter, such as Sentry's `captureException`. */
type DeviceLocationOnError = (cause: unknown, context: {
  operation: DeviceLocationOperation;
}) => void;
type LocationPermissionState = {
  /** `null` until the first read answers. */
  permission: LocationPermission | null;
  /** Reads again, as after the app's own request, and returns what it read. */
  refresh: () => Promise<LocationPermission>;
};
type DeviceLocationConfig = {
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
type PositionReading = {
  status: "read";
  latitude: number;
  longitude: number;
} | {
  status: "noPermission";
};
type DeviceLocation = {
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
  readPosition: (options: {
    timeoutMs: number;
  }) => Promise<PositionReading>;
  /** The permission, read on mount and on every return to the foreground. */
  useLocationPermission: () => LocationPermissionState;
};
/** Reading the phone's location over the app's own expo-location module. */
export declare function createDeviceLocation(config: DeviceLocationConfig): DeviceLocation;
export type { DeviceLocation, DeviceLocationConfig, DeviceLocationOnError, DeviceLocationOperation, LocationModule, LocationPermission, LocationPermissionResponse, LocationPermissionState, PositionReading };