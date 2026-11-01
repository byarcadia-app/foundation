import { ReactElement } from "react";
//#region src/reduce-motion-bridge.d.ts
/**
 * Carries a change to Reduce Motion after launch to Reanimated, which reads it once. It mounts
 * `ReducedMotionConfig` only while the setting differs from its launch value: a mounted one warns
 * on every development launch.
 */
export declare function ReduceMotionBridge(): ReactElement | null;
//#endregion
//#region src/use-reduce-motion.d.ts
/**
 * Whether the system asks to reduce motion, live. Reanimated's `useReducedMotion` is the value at
 * launch and never changes, so it only seeds a mount before the system's first answer.
 */
export declare function useReduceMotion(): boolean;
//#endregion
//#region src/use-reduce-transparency.d.ts
/**
 * Whether iOS asks to reduce transparency, live; `false` on Android. A mount before iOS's first
 * answer starts at `false`: a one-frame flash costs a person who wants the effect nothing.
 */
export declare function useReduceTransparency(): boolean;
//#endregion