/** The slice of react-native the Package touches: `AppState` and its change events. */
export const AppState = {
  addEventListener: (
    _type: "change",
    _listener: (state: "active" | "background" | "inactive") => void,
  ): { remove: () => void } => ({ remove: () => {} }),
};
