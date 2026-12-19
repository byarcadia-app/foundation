import type { LocationModule, LocationPermissionResponse } from "#src/location/location-module.ts";

export const GRANTED: LocationPermissionResponse = {
  granted: true,
  canAskAgain: true,
  status: "granted",
};
export const NOT_ASKED: LocationPermissionResponse = {
  granted: false,
  canAskAgain: true,
  status: "undetermined",
};
/** iOS reports an Allow Once that has expired as never asked. */
export const ALLOW_ONCE_EXPIRED: LocationPermissionResponse = NOT_ASKED;
export const DENIED: LocationPermissionResponse = {
  granted: false,
  canAskAgain: false,
  status: "denied",
};
/** expo-location reports a restriction, such as Screen Time, as denied. */
export const RESTRICTED: LocationPermissionResponse = DENIED;

export const WARSAW = { latitude: 52.23, longitude: 21.01 };

export type FakeLocation = LocationModule & {
  /** What a permission read answers. */
  permission: LocationPermissionResponse;
  /** The permission read itself: swap it for one that rejects. */
  readPermission: () => Promise<LocationPermissionResponse>;
  /** What the request answers once the dialog closes. */
  answer: LocationPermissionResponse;
  /** What the next reading does. */
  position: () => Promise<{ coords: { latitude: number; longitude: number } }>;
  requests: number;
};

export function createFakeLocation(permission: LocationPermissionResponse): FakeLocation {
  const fake: FakeLocation = {
    permission,
    answer: GRANTED,
    position: () => Promise.resolve({ coords: WARSAW }),
    requests: 0,
    readPermission: () => Promise.resolve(fake.permission),
    getForegroundPermissionsAsync: () => fake.readPermission(),
    requestForegroundPermissionsAsync: () => {
      fake.requests += 1;
      fake.permission = fake.answer;
      return Promise.resolve(fake.answer);
    },
    getCurrentPositionAsync: () => fake.position(),
    Accuracy: { Low: 2 },
  };
  return fake;
}
