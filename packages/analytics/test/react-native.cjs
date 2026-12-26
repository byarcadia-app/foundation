/** The part of React Native `posthog-react-native` touches as it loads and captures, for Node. */
const listeners = new Set();

const AppState = {
  currentState: "active",
  addEventListener: (_type, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
};

module.exports = {
  AppState,
  Dimensions: { get: () => ({ width: 402, height: 874 }) },
  Linking: { getInitialURL: async () => "my-app://post/12?text=Mama" },
  NativeModules: {},
  Platform: { OS: "ios", Version: "27.0", constants: {}, select: (options) => options.ios },
  StyleSheet: { create: (styles) => styles },
  /** Moves the app to `state`, as iOS reports it to every listener. */
  moveAppTo: (state) => {
    AppState.currentState = state;
    for (const listener of listeners) {
      listener(state);
    }
  },
};
