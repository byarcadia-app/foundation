import type { AppStateStatus } from "react-native";

type Listener = (state: AppStateStatus) => void;

const listeners = new Set<Listener>();

/** The slice of react-native the Package touches: the app's state, which a test moves. */
export const AppState: {
  currentState: AppStateStatus;
  addEventListener: (type: "change", listener: Listener) => { remove: () => void };
} = {
  currentState: "active",
  addEventListener: (_type, listener) => {
    listeners.add(listener);
    return {
      remove: () => {
        listeners.delete(listener);
      },
    };
  },
};

/** Starts a test in `state` with no `change` listener left over from the one before. */
export function setAppState(state: AppStateStatus) {
  AppState.currentState = state;
  listeners.clear();
}

/** The app moving to `state`: sets it and tells each `change` listener. */
export function changeAppState(state: AppStateStatus) {
  AppState.currentState = state;
  for (const listener of listeners) {
    listener(state);
  }
}

/** How many `change` listeners are subscribed. */
export function appStateListenerCount() {
  return listeners.size;
}
