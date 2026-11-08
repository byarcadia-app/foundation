import { createSystemSetting } from "./system-setting.ts";

const useReduceTransparencySetting = createSystemSetting("reduceTransparencyChanged");

/**
 * Whether iOS asks to reduce transparency, live; `false` on Android. A mount before iOS's first
 * answer starts at `false`: a one-frame flash costs a person who wants the effect nothing.
 */
export function useReduceTransparency(): boolean {
  return useReduceTransparencySetting(false);
}
