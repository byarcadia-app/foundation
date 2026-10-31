import type { AppStateStatus } from "react-native";

/** The slice of react-native the Package touches: the app's state, which a test moves. */
export const AppState: { currentState: AppStateStatus } = { currentState: "active" };

export function setAppState(state: AppStateStatus) {
  AppState.currentState = state;
}
