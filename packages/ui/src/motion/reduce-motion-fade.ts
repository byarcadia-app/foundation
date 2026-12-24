import { Easing, ReduceMotion, withTiming } from "react-native-reanimated";

/** Under Reduce Motion a view changes with a 200 ms fade (Board `id/Motion`). */
const FADE_MS = 200;

/** An opacity run to 1 by that fade, which runs whatever the setting: it is the Reduce Motion form. */
export function reduceMotionFade(): number {
  "worklet";
  return withTiming(1, {
    duration: FADE_MS,
    easing: Easing.out(Easing.ease),
    reduceMotion: ReduceMotion.Never,
  });
}
