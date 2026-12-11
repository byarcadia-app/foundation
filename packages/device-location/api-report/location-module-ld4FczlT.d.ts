/** What expo-location answers for the foreground permission; `status` is `"undetermined"` before any answer. */
type LocationPermissionResponse = {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
};
/** The calls the Package candidate makes on the app's expo-location module, which it passes in whole. */
type LocationModule = {
  getForegroundPermissionsAsync: () => Promise<LocationPermissionResponse>;
  requestForegroundPermissionsAsync: () => Promise<LocationPermissionResponse>;
  getCurrentPositionAsync: (options: {
    accuracy: number;
  }) => Promise<{
    coords: {
      latitude: number;
      longitude: number;
    };
  }>;
  Accuracy: {
    readonly Low: number;
  };
};
export { LocationPermissionResponse as n, LocationModule as t };