import { createContext, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import type { Context, RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance, ViewStyle } from "react-native";
import { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import type { AnimatedStyle, SharedValue } from "react-native-reanimated";

import { MOVE_MS } from "#src/feedback/toast/toast-lift.tsx";
import { useToastLine } from "#src/feedback/toast/toast-placing.ts";
import { boxOf, screenEndOf } from "#src/feedback/toast/use-toast-anchor.ts";
import type { SheetEnd } from "#src/feedback/toast/use-toast-anchor.ts";

type ContentView = ViewInstance["children"][number];

/** Where the content starts and ends under the top of the view that holds it, in points. */
type Extent = { top: number; bottom: number };

/** The views of the content: those of a lone wrapper that fills the screen, such as a centring one. */
function contentIn(view: ContentView, start: number): ContentView[] {
  const children = [...view.children];
  const [lone, second] = children;
  return lone !== undefined &&
    second === undefined &&
    lone.tagName === "RN:View" &&
    lone.children.length > 0 &&
    lone.getBoundingClientRect().top <= start + 1
    ? contentIn(lone, start)
    : children;
}

/**
 * The extent of the content, or `undefined` with none. A lift moves both it and the view it is counted
 * from, so it holds at any moment: React Native counts a shift of a scroll view twice in what it holds.
 */
export function extentOf(view: ViewInstance | null, room: number): Extent | undefined {
  const box = boxOf(view);
  if (view === null || box === null) {
    return undefined;
  }
  const boxes = contentIn(view, box.top + room).map((child) => child.getBoundingClientRect());
  return boxes.length === 0
    ? undefined
    : {
        top: Math.min(...boxes.map(({ top }) => top)) - box.top,
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)) - box.top,
      };
}

/** What a part of a screen that clears a toast by itself counts of the screen around it. */
export type ScreenAround = {
  /** How far the screen lifts all its content; `null` outside a `ScreenLayout`. */
  lift: SharedValue<number> | null;
  /** How far down what covers the screen's top edge reaches, such as a floating header. */
  topCover: number;
};

export const ScreenAroundContext: Context<ScreenAround> = createContext<ScreenAround>({
  lift: null,
  topCover: 0,
});

type Lift = {
  lift: SharedValue<number>;
  /** Whether nothing is lifted or on its way back. */
  isAtRest: () => boolean;
  moveTo: (next: number) => void;
};

/** How far content is lifted off a toast, moved as a toast is. */
export function useLift(): Lift {
  const lift = useSharedValue(0);
  const target = useRef(0);
  const isAtRest = useCallback(() => target.current === 0 && lift.get() === 0, [lift]);
  const moveTo = useCallback(
    (next: number) => {
      // Less is the rounding of a measure.
      if (Math.abs(next - target.current) > 0.5) {
        target.current = next;
        lift.set(withTiming(next, { duration: MOVE_MS }));
      }
    },
    [lift],
  );
  return { lift, isAtRest, moveTo };
}

type ClearOfToastOptions = {
  /** Where the screen ends in the window; `null` for the window's own bottom edge. */
  sheet: SheetEnd["view"] | null;
  /** The room over the content that it keeps, for an inset, a header or a gutter. */
  room: number;
  /** Whether the content stays, as a pager's does, whose pages move on their own. */
  isStill: boolean;
  /** How far down a native header reaches, which iOS may lay over the content; 0 with none. */
  nativeHeaderEnd: number;
};

type ClearOfToast = {
  /** For the view that holds the content. */
  contentRef: RefObject<ViewInstance | null>;
  /** For that view, or for the scroll view around it. */
  liftStyle: AnimatedStyle<ViewStyle>;
  /** For `ScreenAroundContext`, around the content. */
  screenAround: ScreenAround;
};

/**
 * Lifts content that a toast would cover until it ends clear of the toast, where the screen has the
 * height over it, and lets it back as the toast leaves. Content that fills the screen stays.
 */
export function useClearOfToast({
  sheet,
  room,
  isStill,
  nativeHeaderEnd,
}: ClearOfToastOptions): ClearOfToast {
  const line = useToastLine();
  const { height: windowHeight } = useWindowDimensions();
  const contentRef = useRef<ViewInstance>(null);
  const { lift, isAtRest, moveTo } = useLift();
  const restTop = useRef(0);

  // On every render: while a toast is up, the content can grow with it and the window can turn.
  useLayoutEffect(() => {
    let next = 0;
    if (line > 0 && !isStill) {
      if (isAtRest()) {
        restTop.current = boxOf(contentRef.current)?.top ?? 0;
      }
      const extent = extentOf(contentRef.current, room);
      const screenEnd = screenEndOf(sheet, windowHeight);
      if (extent !== undefined && screenEnd !== undefined) {
        const needed = restTop.current + extent.bottom - (screenEnd - line);
        next = needed > 0 && needed <= extent.top - room ? needed : 0;
      }
    }
    moveTo(next);
  });

  // The view that holds a scroll view's content is no `Animated` one, and Reanimated drops in time what
  // it sets on such a view: the scroll view itself moves.
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));

  const topCover = Math.max(room, nativeHeaderEnd);
  const screenAround = useMemo<ScreenAround>(() => ({ lift, topCover }), [lift, topCover]);

  return { contentRef, liftStyle, screenAround };
}
