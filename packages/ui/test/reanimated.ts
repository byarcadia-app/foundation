import { useState, useSyncExternalStore } from "react";
import type { SharedValue } from "react-native-reanimated";

import { View } from "./react-native.tsx";

/** The slice of Reanimated that `accessibility`'s `ReduceMotionBridge` imports. */
export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

export function useReducedMotion(): boolean {
  return false;
}

export function ReducedMotionConfig(): null {
  return null;
}

/** Bumped by every write to a shared value: the UI thread's next frame. */
let frame = 0;
const frameListeners = new Set<() => void>();

const subscribeToFrames = (listener: () => void) => {
  frameListeners.add(listener);
  return () => {
    frameListeners.delete(listener);
  };
};

const nextFrame = () => {
  frame += 1;
  for (const listener of frameListeners) {
    listener();
  }
};

/** A shared value on the JS thread alone: a read answers the last write at once. */
export function makeMutable<T>(initial: T): SharedValue<T> {
  const isUpdater = (next: T | ((value: T) => T)): next is (value: T) => T =>
    typeof next === "function";
  let current = initial;
  const listeners = new Map<number, (value: T) => void>();
  const write = (next: T) => {
    current = next;
    for (const listener of listeners.values()) {
      listener(next);
    }
    nextFrame();
  };
  return {
    get value() {
      return current;
    },
    set value(next) {
      write(next);
    },
    get: () => current,
    set: (next) => {
      write(isUpdater(next) ? next(current) : next);
    },
    addListener: (id, listener) => {
      listeners.set(id, listener);
    },
    removeListener: (id) => {
      listeners.delete(id);
    },
    modify: (modifier) => {
      write(modifier === undefined ? current : modifier(current));
    },
  };
}

export function useSharedValue<T>(initial: T): SharedValue<T> {
  return useState(() => makeMutable(initial))[0];
}

export function useDerivedValue<T>(derive: () => T): { get: () => T } {
  return { get: derive };
}

/** The handler itself, called with the native event as a worklet gets it: no `nativeEvent` wrap. */
export function useAnimatedScrollHandler<E>(handler: (event: E) => void): (event: E) => void {
  return handler;
}

/**
 * Re-renders on any shared-value write, so a test reads the style the worklet draws by then. Real
 * Reanimated never re-renders: a value read in a render body updates here and stays stale there.
 */
export function useAnimatedStyle<S>(style: () => S): S {
  useSyncExternalStore(subscribeToFrames, () => frame);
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
