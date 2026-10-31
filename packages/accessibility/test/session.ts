import { vi } from "vite-plus/test";

type Launch = { isReduceMotionEnabled?: boolean; isReduceTransparencyEnabled?: boolean };

/**
 * Launches the app anew: the Package keeps the last value it read for the whole session, so each
 * test loads it, and the stand-ins it reads, fresh. React and Testing Library load once.
 */
export async function launchApp({
  isReduceMotionEnabled = false,
  isReduceTransparencyEnabled = false,
}: Launch = {}) {
  vi.resetModules();
  const reactNative = await import("#test/react-native.ts");
  const reanimated = await import("#test/reanimated.ts");
  reactNative.setSystemSetting("reduceMotionChanged", isReduceMotionEnabled);
  reactNative.setSystemSetting("reduceTransparencyChanged", isReduceTransparencyEnabled);
  reanimated.launchWithReduceMotion(isReduceMotionEnabled);

  const accessibility = await import("#src/index.ts");
  return { ...accessibility, ...reactNative, ...reanimated };
}
