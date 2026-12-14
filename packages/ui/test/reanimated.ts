import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { FlatList } from "./flat-list.tsx";
import { View } from "./react-native.tsx";

export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

type Mode = (typeof ReduceMotion)[keyof typeof ReduceMotion];

let atLaunch = false;
// Reanimated's `ReducedMotionManager`: what an animation with the default `ReduceMotion.System` obeys.
let isReducingMotion = false;
let mountedConfigs = 0;
const warnings: string[] = [];

/** What Reanimated read from iOS as the app launched; it never reads again. */
export function launchWithReduceMotion(isEnabled: boolean): void {
  atLaunch = isEnabled;
  isReducingMotion = isEnabled;
}

export function useReducedMotion(): boolean {
  return atLaunch;
}

/** Overrides the launch value while mounted, warns as a development build does, and restores it on unmount. */
export function ReducedMotionConfig({ mode }: { mode: Mode }): null {
  // Reanimated warns once per mount, with the first mode.
  const firstMode = useRef(mode);
  useEffect(() => {
    warnings.push(`Reduced motion setting is overwritten with mode '${firstMode.current}'.`);
    mountedConfigs += 1;
    return () => {
      mountedConfigs -= 1;
    };
  }, []);

  useEffect(() => {
    const wasReducingMotion = isReducingMotion;
    isReducingMotion = mode === ReduceMotion.System ? atLaunch : mode === ReduceMotion.Always;
    return () => {
      isReducingMotion = wasReducingMotion;
    };
  }, [mode]);

  return null;
}

/** Whether an animation that follows the system setting skips its motion now. */
export function isReanimatedReducingMotion(): boolean {
  return isReducingMotion;
}

/** How many `ReducedMotionConfig` overrides are mounted now. */
export function mountedConfigCount(): number {
  return mountedConfigs;
}

/** The warnings every `ReducedMotionConfig` mounted so far has logged. */
export function reducedMotionWarnings(): readonly string[] {
  return warnings;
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

/**
 * The scroll event a scroll view hands the handler of `useAnimatedScrollHandler` as the person
 * drags it to `y`. React Native types it as a synthetic event, and Reanimated calls the worklet
 * with the native event unwrapped, so it carries both: the stand-in's handler is the worklet.
 */
export function scrollEventAt(y: number): NativeSyntheticEvent<NativeScrollEvent> {
  const native: NativeScrollEvent = {
    contentOffset: { x: 0, y },
    contentInset: { top: 0, left: 0, bottom: 0, right: 0 },
    contentSize: { width: 393, height: 2000 },
    layoutMeasurement: { width: 393, height: 852 },
    zoomScale: 1,
  };
  return {
    ...native,
    bubbles: false,
    cancelable: false,
    currentTarget: 0,
    defaultPrevented: false,
    dispatchConfig: { registrationName: "onScroll" },
    eventPhase: 0,
    preventDefault: () => {},
    isDefaultPrevented: () => false,
    stopPropagation: () => {},
    isPropagationStopped: () => false,
    isTrusted: true,
    nativeEvent: native,
    persist: () => {},
    target: 0,
    timeStamp: 0,
    type: "scroll",
  };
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

/** Runs `react` after each frame whose `prepare` answers anew, with the answer before it. */
export function useAnimatedReaction<T>(
  prepare: () => T,
  react: (prepared: T, previous: T | null) => void,
): void {
  useSyncExternalStore(subscribeToFrames, () => frame);
  const previous = useRef<T | null>(null);
  const prepared = prepare();
  useEffect(() => {
    if (prepared !== previous.current) {
      react(prepared, previous.current);
      previous.current = prepared;
    }
  });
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

const Animated = { View, FlatList };

export default Animated;
