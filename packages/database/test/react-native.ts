/** The slice of react-native the focus hook touches: `AppState` and its change events. */
type AppStateStatus = "active" | "background" | "inactive";

type Listener = (state: AppStateStatus) => void;

const listeners = new Set<Listener>();

export const AppState = {
  addEventListener: (_type: "change", listener: Listener): { remove: () => void } => {
    listeners.add(listener);
    return {
      remove: () => {
        listeners.delete(listener);
      },
    };
  },
};

/** What React Native reports when the app moves to `state`. */
export function moveAppTo(state: AppStateStatus): void {
  for (const listener of listeners) {
    listener(state);
  }
}

/** How many `AppState` listeners are registered: none once every hook has unmounted. */
export function appStateListenerCount(): number {
  return listeners.size;
}

export function resetAppState(): void {
  listeners.clear();
}
