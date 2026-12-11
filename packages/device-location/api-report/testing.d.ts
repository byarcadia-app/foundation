import { n as LocationPermissionResponse, t as LocationModule } from "./location-module-ld4FczlT.js";
export declare const GRANTED: LocationPermissionResponse;
export declare const NOT_ASKED: LocationPermissionResponse;
/** iOS reports an Allow Once that has expired as never asked. */
export declare const ALLOW_ONCE_EXPIRED: LocationPermissionResponse;
export declare const DENIED: LocationPermissionResponse;
/** expo-location reports a restriction, such as Screen Time, as denied. */
export declare const RESTRICTED: LocationPermissionResponse;
export declare const WARSAW: {
  latitude: number;
  longitude: number;
};
type FakeLocation = LocationModule & {
  /** What a permission read answers. */
  permission: LocationPermissionResponse;
  /** The permission read itself: swap it for one that rejects. */
  readPermission: () => Promise<LocationPermissionResponse>;
  /** What the request answers once the dialog closes. */
  answer: LocationPermissionResponse;
  /** What the next reading does. */
  position: () => Promise<{
    coords: {
      latitude: number;
      longitude: number;
    };
  }>;
  requests: number;
};
export declare function createFakeLocation(permission: LocationPermissionResponse): FakeLocation;
export type { FakeLocation };