import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { SharedValue } from "react-native-reanimated";

import { FlatList } from "./flat-list.tsx";
import { View } from "./react-native.tsx";
import { ScrollView } from "./scroll-view.tsx";
import { resetAfterEachTest } from "./stand-in-reset.ts";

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

/** The warnings every `ReducedMotionConfig` mounted in this test has logged. */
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

/** Whether the UI thread has yet to draw a frame of an animation started from now on. */
let isHolding = false;
/** What the next write starts, told by the builder that made its value. */
let isNextWriteHeld = false;
let isNextWriteLoop = false;
const loops = new Set<object>();

/** Holds every animation started from now on at the value it starts from. */
export function holdAnimations(): void {
  isHolding = true;
}

/** How many shared values an endless `withRepeat` moves now. */
export function runningLoopCount(): number {
  return loops.size;
}

/** A shared value on the JS thread alone: a read answers the last write at once. */
export function makeMutable<T>(initial: T): SharedValue<T> {
  const isUpdater = (next: T | ((value: T) => T)): next is (value: T) => T =>
    typeof next === "function";
  let current = initial;
  const listeners = new Map<number, (value: T) => void>();
  /** Stands for this shared value among the running loops. */
  const identity = {};
  const write = (next: T) => {
    // A write cancels what ran before it, as on the UI thread.
    if (isNextWriteLoop) {
      loops.add(identity);
    } else {
      loops.delete(identity);
    }
    isNextWriteLoop = false;
    if (isNextWriteHeld) {
      isNextWriteHeld = false;
      return;
    }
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

let areFrameRendersStopped = false;

/** A frame re-renders no styled component from now on, as with real Reanimated; reactions still run. */
export function stopFrameRenders(): void {
  areFrameRendersStopped = true;
}

/**
 * Re-renders on any shared-value write, so a test reads the style the worklet draws by then. Real
 * Reanimated never re-renders: a value read in a render body updates here and stays stale there.
 */
export function useAnimatedStyle<S>(style: () => S): S {
  useSyncExternalStore(subscribeToFrames, () => (areFrameRendersStopped ? 0 : frame));
  return style();
}

/** Runs `react` after each render or frame whose `prepare` answers anew, with the answer before. */
export function useAnimatedReaction<T>(
  prepare: () => T,
  react: (prepared: T, previous: T | null) => void,
): void {
  const previous = useRef<T | null>(null);
  const run = () => {
    const prepared = prepare();
    const before = previous.current;
    if (prepared !== before) {
      previous.current = prepared;
      react(prepared, before);
    }
  };
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
    run();
  });
  useEffect(
    () =>
      subscribeToFrames(() => {
        latest.current();
      }),
    [],
  );
}

/** The fields of a `withTiming` or `withSpring` config the Package passes. */
type AnimationConfig = {
  duration?: number;
  easing?: (progress: number) => number;
  reduceMotion?: Mode;
  mass?: number;
  stiffness?: number;
  damping?: number;
  velocity?: number;
};

/** An animation a component started, in order: its kind, where it ends and how it gets there. */
export type StartedAnimation = {
  kind: "timing" | "spring";
  target: unknown;
  config: AnimationConfig | undefined;
};

/** Every `withTiming` and `withSpring` started in this test. */
export const startedAnimations: StartedAnimation[] = [];

/** Animations end at once, unless held. */
export function withTiming<T>(target: T, config?: AnimationConfig): T {
  startedAnimations.push({ kind: "timing", target, config });
  isNextWriteHeld = isHolding;
  return target;
}

/** Springs end at once too. */
export function withSpring<T>(target: T, config?: AnimationConfig): T {
  startedAnimations.push({ kind: "spring", target, config });
  isNextWriteHeld = isHolding;
  return target;
}

/**
 * The repeated animation ends at its target; with no count above 0 it runs until cancelled. A
 * reversing one with no end never leaves its start while Reanimated reduces motion.
 */
export function withRepeat<T>(
  ...[animation, numberOfReps = 2, isReversed = false, , reduceMotion = ReduceMotion.System]: [
    animation: T,
    numberOfReps?: number,
    isReversed?: boolean,
    callback?: undefined,
    reduceMotion?: Mode,
  ]
): T {
  const isReduced =
    reduceMotion === ReduceMotion.System ? isReducingMotion : reduceMotion === ReduceMotion.Always;
  if (isReduced && isReversed && numberOfReps <= 0) {
    isNextWriteHeld = true;
    return animation;
  }
  isNextWriteLoop = numberOfReps <= 0;
  return animation;
}

/** As Reanimated cancels: by writing the value the animation stands at. */
export function cancelAnimation<T>(value: SharedValue<T>): void {
  value.set(value.get());
}

export const Easing = {
  ease: (progress: number): number => progress,
  inOut:
    (easing: (progress: number) => number) =>
    (progress: number): number =>
      easing(progress),
  out:
    (easing: (progress: number) => number) =>
    (progress: number): number =>
      1 - easing(1 - progress),
};

type Measurable = {
  windowRect?: () => { x: number; y: number; width: number; height: number } | undefined;
};

/** A ref a `measure` reads, set by the view it is handed to. */
export function useAnimatedRef(): { current: Measurable | null } {
  return useRef<Measurable | null>(null);
}

/** The view's box on screen, read at once as the UI thread does; `null` before it is laid out. */
export function measure(ref: { current: Measurable | null }): {
  x: number;
  y: number;
  width: number;
  height: number;
  pageX: number;
  pageY: number;
} | null {
  const rect = ref.current?.windowRect?.();
  if (rect === undefined) {
    return null;
  }
  return { x: 0, y: 0, width: rect.width, height: rect.height, pageX: rect.x, pageY: rect.y };
}

export const Extrapolation = { CLAMP: "clamp" } as const;

export function interpolate(value: number, input: number[], output: number[]): number {
  const [inMin = 0, inMax = 1] = input;
  const [outMin = 0, outMax = 1] = output;
  const progress = Math.min(Math.max((value - inMin) / (inMax - inMin), 0), 1);
  return outMin + progress * (outMax - outMin);
}

// The mounted overrides are counted down as `ReducedMotionConfig` unmounts.
resetAfterEachTest(() => {
  launchWithReduceMotion(false);
  isHolding = false;
  areFrameRendersStopped = false;
  isNextWriteHeld = false;
  isNextWriteLoop = false;
  loops.clear();
  startedAnimations.length = 0;
  warnings.length = 0;
});

const Animated = { View, FlatList, ScrollView };

export default Animated;
