import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import type { ViewStyle } from "react-native";

import { resetAfterEachTest } from "./stand-in-reset.ts";

/** gesture-handler's root, drawn as a `div` that keeps its style. */
export function GestureHandlerRootView({
  children,
  style,
}: {
  children?: ReactNode;
  style?: ViewStyle;
}): ReactElement {
  return (
    <div data-testid="gesture-root" data-style={JSON.stringify(style)}>
      {children}
    </div>
  );
}

/** The fields of a pan's event the Package reads, in window points and points per second. */
export type PanEvent = {
  absoluteX: number;
  absoluteY: number;
  translationX: number;
  translationY: number;
  velocityX: number;
  velocityY: number;
};

type PanConfig = {
  testID?: string;
  activeOffsetX?: number[];
  failOffsetY?: number[];
  onBegin?: (event: PanEvent) => void;
  onActivate?: (event: PanEvent) => void;
  onUpdate?: (event: PanEvent) => void;
  onDeactivate?: (event: PanEvent) => void;
};

type PanGesture = { handlerTag: number; config: PanConfig };

let nextTag = 1;
/** The config each pan rendered last, by its handler tag. */
const pans = new Map<number, PanConfig>();
const failed = new Set<number>();

/** A pan whose config follows each render, as the hook updates the native handler. */
export function usePanGesture(config: PanConfig): PanGesture {
  const [handlerTag] = useState(() => {
    nextTag += 1;
    return nextTag;
  });
  pans.set(handlerTag, config);
  return { handlerTag, config };
}

/** Draws its child alone: the test drives the gesture with `pan`. */
export function GestureDetector({
  children,
}: {
  gesture: PanGesture;
  children: ReactNode;
}): ReactNode {
  return children;
}

export const GestureStateManager = {
  fail: (handlerTag: number): void => {
    failed.add(handlerTag);
  },
};

/** One finger's pan, as iOS reports it from touch-down to release. */
export type Pan = {
  /** Where the finger comes down, in window points. */
  at?: { x: number; y: number };
  /** How far it moves sideways by the release. */
  translationX: number;
  /** How fast it moves sideways at the release, in points per second. */
  velocityX?: number;
  /** Whether the finger lifts; a finger held stays where it moved to. */
  isReleased?: boolean;
};

/**
 * A finger pans across the last pan rendered: it begins, and unless a callback failed it, activates,
 * moves and releases. Returns whether the pan activated.
 */
export function pan({
  at = { x: 200, y: 400 },
  translationX,
  velocityX = 0,
  isReleased = true,
}: Pan): boolean {
  const last = [...pans.keys()].at(-1);
  if (last === undefined) {
    throw new Error("pan with no pan gesture rendered");
  }
  const config = (): PanConfig => pans.get(last) ?? {};
  const event = (translation: number, velocity: number): PanEvent => ({
    absoluteX: at.x + translation,
    absoluteY: at.y,
    translationX: translation,
    translationY: 0,
    velocityX: velocity,
    velocityY: 0,
  });
  failed.delete(last);
  config().onBegin?.(event(0, 0));
  if (failed.has(last)) {
    return false;
  }
  config().onActivate?.(event(0, 0));
  config().onUpdate?.(event(translationX, velocityX));
  if (isReleased) {
    config().onDeactivate?.(event(translationX, velocityX));
  }
  return true;
}

// Without this, `pan` drives the pan an earlier test rendered.
resetAfterEachTest(() => {
  pans.clear();
  failed.clear();
});
