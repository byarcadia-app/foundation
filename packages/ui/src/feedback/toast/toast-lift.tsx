import { useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode } from "react";
import type { ViewInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TOAST_GAP, ToastPlacingContext } from "./toast-placing.ts";

/** How long a toast, or content under it, takes to a new place: about as long as iOS moves a sheet. */
export const MOVE_MS = 250;

/** The tallest toast at the bottom of `area`, whose one child holds HeroUI's toasts; 0 with none. */
function tallestToast(area: ViewInstance | null): number {
  // React Native's Jest preset hands a ref with no DOM reads.
  if (area === null || !("getBoundingClientRect" in area)) {
    return 0;
  }
  const { top } = area.getBoundingClientRect();
  const boxes = [...area.children]
    .flatMap((stack) => [...stack.children])
    .map((toast) => toast.getBoundingClientRect())
    // A toast at the top starts at the top of the area.
    .filter((box) => box.top > top);
  return Math.max(0, ...boxes.map(({ height }) => height));
}

/** HeroUI's `contentWrapper`: holds the toasts over the place the screen in front says. */
export function liftToasts(toasts: ReactNode): ReactElement {
  return <ToastLift>{toasts}</ToastLift>;
}

/**
 * The room under the toasts. It is a margin of the area that holds them, so what takes a tap moves
 * with what is seen, and a toast at the top stays where it is.
 */
function ToastLift({ children }: { children: ReactNode }): ReactNode {
  const { places, fallbackBottom } = useContext(ToastPlacingContext);
  const { bottom: safeBottom } = useSafeAreaInsets();
  const place =
    useSyncExternalStore(places.subscribe, places.readPlace)?.bottom ??
    fallbackBottom ??
    safeBottom + TOAST_GAP;
  const area = useRef<ViewInstance>(null);
  const lift = useSharedValue(place);
  const style = useAnimatedStyle(() => ({ flex: 1, marginBottom: lift.get() }));

  useEffect(() => {
    lift.set(withTiming(place, { duration: MOVE_MS }));
  }, [lift, place]);

  // On every render: HeroUI renders this again for each toast that comes or goes.
  useLayoutEffect(() => {
    places.setHeight(tallestToast(area.current));
  });
  useLayoutEffect(
    () => () => {
      places.setHeight(0);
    },
    [places],
  );

  return (
    <Animated.View ref={area} style={style} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}
