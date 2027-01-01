import { useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance, ViewStyle } from "react-native";
import { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import type { AnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MOVE_MS } from "#src/feedback/toast/toast-lift.tsx";
import { useToastLine } from "#src/feedback/toast/toast-placing.ts";
import { boxOf, SheetEndContext } from "#src/feedback/toast/use-toast-anchor.ts";
import { extentOf, ScreenRiseContext } from "#src/screen/clear-of-toast.ts";

type HostView = NonNullable<ViewInstance["parentElement"]>;

/** By React Native's tag of a scroll view, which its content view does not share. */
function scrollViewAround(view: HostView | ViewInstance): HostView | null {
  let around = view.parentElement;
  while (around !== null && !around.tagName.endsWith("ScrollView")) {
    around = around.parentElement;
  }
  return around;
}

type StateClearOfToast = {
  /** For the view that holds the parts and fills the state's scroll view. */
  partsRef: RefObject<ViewInstance | null>;
  riseStyle: AnimatedStyle<ViewStyle>;
  /** Room to scroll in points, where the parts are covered and the state has too little height over them. */
  room: number;
  onPartsLayout: () => void;
};

/**
 * Raises the parts of a state that a toast would cover inside the state's own scroll view, until they
 * end clear of the toast, and lets them back as it leaves. `isInsetByIos` says whether iOS adds the
 * bottom safe area to what the state scrolls.
 */
export function useStateClearOfToast(isInsetByIos: boolean): StateClearOfToast {
  const line = useToastLine();
  const { height: windowHeight } = useWindowDimensions();
  const { bottom: safeBottom } = useSafeAreaInsets();
  const sheet = useContext(SheetEndContext);
  const { lift: screenLift, cover } = useContext(ScreenRiseContext);
  const partsRef = useRef<ViewInstance>(null);
  const rest = useRef({ top: 0, content: 0 });
  const target = useRef(0);
  const rise = useSharedValue(0);
  const [room, setRoom] = useState(0);

  const clear = useCallback(() => {
    const parts = partsRef.current;
    const held = boxOf(parts);
    const screen = sheet === null ? { top: 0, bottom: windowHeight } : boxOf(sheet.view.current);
    if (parts === null || held === null || screen === null) {
      return;
    }
    const state = line > 0 ? scrollViewAround(parts) : null;
    const extent = state === null ? undefined : extentOf(parts, 0);
    let next = { rise: 0, room: 0 };
    if (state !== null && extent !== undefined) {
      const { top, height } = state.getBoundingClientRect();
      // A lift of the whole screen moves the state too, and the style below takes it off the rise.
      if (screenLift === null || screenLift.get() === 0) {
        // The content can rest under the state's top, by an inset iOS adds over it.
        const content = parts.parentElement?.getBoundingClientRect().top ?? top;
        rest.current = { top, content };
      }
      const { top: start, content } = rest.current;
      const toastEdge = screen.bottom + (sheet?.below ?? 0) - line;
      const covered = content + extent.bottom - toastEdge;
      const heightOver = content + extent.top - Math.max(start, screen.top + cover);
      const fits = held.height <= height + 1;
      if (fits && covered <= heightOver) {
        next = { rise: Math.max(covered, 0), room: 0 };
      } else if (scrollViewAround(state) === null) {
        // What holds the state scrolls it clear; with nothing around it, the state scrolls itself.
        // Counted from the end of the scroll, so it holds wherever the person has scrolled to.
        const end = start + height;
        const inset = fits || !isInsetByIos ? 0 : Math.max(end - screen.bottom + safeBottom, 0);
        const below = held.height - extent.bottom;
        next = { rise: 0, room: Math.max(end - below - inset - toastEdge, 0) };
      }
    }
    // Less is the rounding of a measure.
    if (Math.abs(next.rise - target.current) > 0.5) {
      target.current = next.rise;
      rise.set(withTiming(next.rise, { duration: MOVE_MS }));
    }
    setRoom((last) => (Math.abs(next.room - last) > 0.5 ? next.room : last));
  }, [line, windowHeight, safeBottom, sheet, screenLift, cover, isInsetByIos, rise]);
  // On every render: while a toast is up, the parts can change with it and the window can turn.
  useLayoutEffect(clear);

  const riseStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(rise.get() - (screenLift?.get() ?? 0), 0) }],
  }));

  return { partsRef, riseStyle, room, onPartsLayout: clear };
}
