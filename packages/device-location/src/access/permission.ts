import type { LocationPermissionResponse } from "#src/location/location-module.ts";

/**
 * What the person has allowed. Denied and Restricted are one state: the system reports both as
 * denied. An Allow Once that has expired is back to `notAsked`.
 */
export type LocationPermission = "notAsked" | "granted" | "denied";

export function permissionOf(response: LocationPermissionResponse): LocationPermission {
  if (response.granted) {
    return "granted";
  }
  return response.status === "undetermined" ? "notAsked" : "denied";
}
