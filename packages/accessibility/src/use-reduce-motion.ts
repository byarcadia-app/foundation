import { useReducedMotion } from "react-native-reanimated";

import { createSystemSetting } from "./system-setting.ts";

const useReduceMotionSetting = createSystemSetting("reduceMotionChanged");

/**
 * Whether the system asks to reduce motion, live. Reanimated's `useReducedMotion` is the value at
 * launch and never changes, so it only seeds a mount before the system's first answer.
 */
export function useReduceMotion(): boolean {
  return useReduceMotionSetting(useReducedMotion());
}
