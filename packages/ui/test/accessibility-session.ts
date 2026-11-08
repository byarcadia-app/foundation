import { vi } from "vite-plus/test";

type Launch = { isReduceMotionEnabled?: boolean; isReduceTransparencyEnabled?: boolean };

/**
 * Launches the app anew: the accessibility hooks keep the last value they read for the whole
 * session, so each test loads them, and the stand-ins they read, fresh. React and Testing Library
 * load once.
 */
export async function launchAccessibility({
  isReduceMotionEnabled = false,
  isReduceTransparencyEnabled = false,
}: Launch = {}) {
  vi.resetModules();
  const reactNative = await import("#test/react-native.tsx");
  const reanimated = await import("#test/reanimated.ts");
  reactNative.setSystemSetting("reduceMotionChanged", isReduceMotionEnabled);
  reactNative.setSystemSetting("reduceTransparencyChanged", isReduceTransparencyEnabled);
  reanimated.launchWithReduceMotion(isReduceMotionEnabled);

  const ui = await import("#src/index.ts");
  return {
    ReduceMotionBridge: ui.ReduceMotionBridge,
    useReduceMotion: ui.useReduceMotion,
    useReduceTransparency: ui.useReduceTransparency,
    setSystemSetting: reactNative.setSystemSetting,
    listenerCount: reactNative.listenerCount,
    isReanimatedReducingMotion: reanimated.isReanimatedReducingMotion,
    mountedConfigCount: reanimated.mountedConfigCount,
    reducedMotionWarnings: reanimated.reducedMotionWarnings,
  };
}
