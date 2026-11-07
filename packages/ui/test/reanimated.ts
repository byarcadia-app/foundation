import { useState } from "react";

import { View } from "./react-native.tsx";

/** The slice of Reanimated that `accessibility`'s `ReduceMotionBridge` imports. */
export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

export function useReducedMotion(): boolean {
  return false;
}

export function ReducedMotionConfig(): null {
  return null;
}

/** A shared value on the JS thread alone: a read answers the last write at once. */
export type Mutable<T> = { value: T; get: () => T; set: (next: T) => void };

export function makeMutable<T>(initial: T): Mutable<T> {
  const mutable: Mutable<T> = {
    value: initial,
    get: () => mutable.value,
    set: (next) => {
      mutable.value = next;
    },
  };
  return mutable;
}

export function useSharedValue<T>(initial: T): Mutable<T> {
  return useState(() => makeMutable(initial))[0];
}

export function useDerivedValue<T>(derive: () => T): { get: () => T } {
  return { get: derive };
}

/** The handler itself: the scaffold's tests never scroll. */
export function useAnimatedScrollHandler<E>(handler: (event: E) => void): (event: E) => void {
  return handler;
}

export function useAnimatedStyle<S>(style: () => S): S {
  return style();
}

/** Animations end at once. */
export function withTiming<T>(target: T): T {
  return target;
}

export const Extrapolation = { CLAMP: "clamp" } as const;

export function interpolate(value: number, input: number[], output: number[]): number {
  const [inMin = 0, inMax = 1] = input;
  const [outMin = 0, outMax = 1] = output;
  const progress = Math.min(Math.max((value - inMin) / (inMax - inMin), 0), 1);
  return outMin + progress * (outMax - outMin);
}

const Animated = { View };

export default Animated;
