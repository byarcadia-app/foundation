import { useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance, ViewStyle } from "react-native";
import { useAnimatedReaction, useAnimatedStyle } from "react-native-reanimated";
import type { AnimatedStyle } from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useToastLine } from "#src/feedback/toast/toast-placing.ts";
import { boxOf, SheetEndContext } from "#src/feedback/toast/use-toast-anchor.ts";
import { extentOf, ScreenAroundContext, useLift } from "#src/screen/clear-of-toast.ts";

type HostView = NonNullable<ViewInstance["parentElement"]>;

/** By React Native's tag of a scroll view, which its content view does not share. */
function scrollViewAround(view: HostView | ViewInstance): HostView | null {
  let around = view.parentElement;
  while (around !== null && !around.tagName.endsWith("ScrollView")) {
    around = around.parentElement;
  }
  return around;
}

/** Where the state stands with nothing lifted. */
type Rest = {
  stateTop: number;
  /** Under `stateTop` where iOS adds an inset over the content. */
  contentTop: number;
  /** The top of what the scroll view around the state scrolls, which a scroll moves. */
  outerTop: number;
};

type Measured = {
  rest: Rest;
  stateHeight: number;
  contentHeight: number;
  /** Where the parts start and end under the content's top. */
  parts: { top: number; bottom: number };
  /** Where the parts can rise to, and where they end clear of the toast. */
  highest: number;
  lowest: number;
  /** What iOS adds under content taller than the state. */
  iosInset: number;
};

type Clearance = { rise: number; room: number };

const NO_CLEARANCE: Clearance = { rise: 0, room: 0 };

/** How far the parts rise, or the room they need to scroll clear where the height over them is short. */
function clearanceOf({
  rest: { stateTop, contentTop },
  stateHeight,
  contentHeight,
  parts,
  highest,
  lowest,
  iosInset,
}: Measured): Clearance {
  const covered = contentTop + parts.bottom - lowest;
  const heightOver = contentTop + parts.top - Math.max(stateTop, highest);
  const fits = contentHeight <= stateHeight + 1;
  if (fits && covered <= heightOver) {
    return { rise: Math.max(covered, 0), room: 0 };
  }
  // Counted from the end of the scroll, so it holds wherever the person has scrolled to.
  const scrolledEnd = stateTop + stateHeight - (fits ? 0 : iosInset);
  const belowParts = contentHeight - parts.bottom;
  return { rise: 0, room: Math.max(scrolledEnd - belowParts - lowest, 0) };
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
  // Not `useSafeAreaInsets`, which throws where an app's test renders a state with no provider.
  const safeBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const sheet = useContext(SheetEndContext);
  const { lift: screenLift, topCover } = useContext(ScreenAroundContext);
  const partsRef = useRef<ViewInstance>(null);
  const rest = useRef<Rest | null>(null);
  const { lift: rise, moveTo } = useLift();
  const [room, setRoom] = useState(0);

  const clear = useCallback(() => {
    const view = partsRef.current;
    const box = boxOf(view);
    const screen = sheet === null ? { top: 0, bottom: windowHeight } : boxOf(sheet.view.current);
    if (view === null || box === null || screen === null) {
      return;
    }
    const state = line > 0 ? scrollViewAround(view) : null;
    const parts = state === null ? undefined : extentOf(view, 0);
    const isScreenLifted = screenLift !== null && screenLift.get() !== 0;
    let next = NO_CLEARANCE;
    if (state === null) {
      rest.current = null;
    } else if (parts !== undefined) {
      const outer = scrollViewAround(state);
      const { top, height } = state.getBoundingClientRect();
      // A lift of the whole screen moves the state too: what it measures then is not where it rests.
      if (!isScreenLifted) {
        const contentTop = view.parentElement?.getBoundingClientRect().top ?? top;
        const outerTop = outer?.children[0]?.getBoundingClientRect().top ?? 0;
        // A scroll around the state since the toast came moves all three, and is no reason to rise less.
        const scrolled = outerTop - (rest.current?.outerTop ?? outerTop);
        rest.current = {
          stateTop: top - scrolled,
          contentTop: contentTop - scrolled,
          outerTop: outerTop - scrolled,
        };
      }
      if (rest.current !== null) {
        next = clearanceOf({
          rest: rest.current,
          stateHeight: height,
          contentHeight: box.height,
          parts,
          highest: screen.top + topCover,
          lowest: screen.bottom + (sheet?.below ?? 0) - line,
          iosInset: isInsetByIos
            ? Math.max(rest.current.stateTop + height - screen.bottom + safeBottom, 0)
            : 0,
        });
      }
      // What scrolls around the state has the room, and a screen that lifts the state needs none.
      if (outer !== null || isScreenLifted) {
        next = { ...next, room: 0 };
      }
    }
    moveTo(next.rise);
    setRoom((last) => (Math.abs(next.room - last) > 0.5 ? next.room : last));
  }, [line, windowHeight, safeBottom, sheet, screenLift, topCover, isInsetByIos, moveTo]);
  // On every render: while a toast is up, the parts can change with it and the window can turn.
  useLayoutEffect(clear);

  // The screen starts its lift after this state has measured, and can end one with no render here.
  useAnimatedReaction(
    () => screenLift !== null && screenLift.get() !== 0,
    (isLifted, wasLifted) => {
      if (wasLifted !== null && isLifted !== wasLifted) {
        scheduleOnRN(clear);
      }
    },
    [screenLift, clear],
  );

  const riseStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(rise.get() - (screenLift?.get() ?? 0), 0) }],
  }));

  return { partsRef, riseStyle, room, onPartsLayout: clear };
}
