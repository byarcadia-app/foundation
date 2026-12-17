import { cn } from "heroui-native";
import { Children, isValidElement, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { GestureDetector, GestureStateManager, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  measure,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { AnimatedRef } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";
import { springConfig } from "#src/motion/spring.ts";
import type { Spring } from "#src/motion/spring.ts";
import { reportThrow } from "#src/rethrow-later.ts";
import { useUiErrorHandler } from "#src/ui-provider.tsx";

import { isInsideAny, pageAfterRelease, rubberBand } from "./release.ts";
import type { Frame } from "./release.ts";

/** A swipe settles with the 0.4 s spring, no bounce; after a flick it bounces slightly. */
const SETTLE: Spring = {};
const FLICK: Spring = { damping: 0.8 };
/** A finger moving this far sideways turns the page; this far up or down leaves it to a scroll. */
const PAGE_SLOP = 10;
/** Under Reduce Motion a page changes with a 200 ms cross-fade (Board `id/Motion`). */
const FADE_MS = 200;

/** A view of the app's that keeps a touch from the pager while its page shows. */
export type PagerClaim = {
  /** The page the view sits on, from 0. */
  readonly page: number;
  /** The view: a touch that starts inside its box on screen never turns the page. */
  readonly area: AnimatedRef<View>;
};

export type SwipePagerProps = {
  /** The pages, one child each, in order. */
  children: ReactNode;
  /** The page shown, from 0. A new value from the app, such as a "Continue" press, settles there. */
  page: number;
  /** A swipe has landed on `page`. A throw goes to `UiProvider`'s `onError`. */
  onPageChange: (page: number) => void;
  /** The app's own views on the pages, such as a slider, whose touches the pager leaves alone. */
  claims?: readonly PagerClaim[];
  /** The pager's frame, on top of `flex-1 overflow-hidden`. */
  className?: string;
  /** On the frame and on its pan, which gesture-handler's `getByGestureTestId` finds in a test. */
  testID?: string;
};

/**
 * Pages side by side that follow the finger and settle with a spring, a slight bounce after a flick.
 * Under Reduce Motion a 40 pt swipe or a flick cross-fades to the next page, and nothing springs.
 */
export function SwipePager({
  children,
  page,
  onPageChange,
  claims = [],
  className,
  testID,
}: SwipePagerProps): ReactNode {
  const isReduceMotion = useReduceMotion();
  const onError = useUiErrorHandler();
  const pages = Children.toArray(children);
  const count = pages.length;
  const [width, setWidth] = useState(0);
  const offset = useSharedValue(0);
  const opacity = useSharedValue(1);
  /** The page the pager stands at or settles on. */
  const target = useSharedValue(page);
  const start = useSharedValue(0);
  /** The pan's handler tag, which a claimed touch fails from `onBegin`. */
  const pagerTag = useSharedValue(-1);
  /** The last page a swipe reported: `page` coming back as it needs no settle, the track is there. */
  const reported = useRef(page);

  const report = useCallback(
    (next: number) => {
      reported.current = next;
      try {
        onPageChange(next);
      } catch (cause) {
        reportThrow(onError, cause, "ui.swipePager.pageChange");
      }
    },
    [onPageChange, onError],
  );

  const settle = useCallback(
    (next: number, spring: Spring, velocity: number) => {
      "worklet";
      target.set(next);
      if (isReduceMotion) {
        offset.set(-next * width);
        opacity.set(0);
        // The cross-fade is the Reduce Motion form itself, so it runs whatever the setting.
        opacity.set(
          withTiming(1, {
            duration: FADE_MS,
            easing: Easing.out(Easing.ease),
            reduceMotion: ReduceMotion.Never,
          }),
        );
        return;
      }
      offset.set(withSpring(-next * width, { ...springConfig(spring), velocity }));
    },
    [isReduceMotion, width, offset, opacity, target],
  );

  // A new width puts the pager at its page at once.
  useEffect(() => {
    if (width > 0) {
      offset.set(-target.get() * width);
    }
  }, [width, offset, target]);
  useEffect(() => {
    if (page === reported.current) {
      return;
    }
    reported.current = page;
    if (width > 0 && target.get() !== page) {
      settle(page, SETTLE, 0);
    } else {
      target.set(page);
    }
  }, [page, width, target, settle]);

  const pan = usePanGesture({
    ...(testID === undefined ? {} : { testID }),
    activeOffsetX: [-PAGE_SLOP, PAGE_SLOP],
    failOffsetY: [-PAGE_SLOP, PAGE_SLOP],
    onBegin: (event) => {
      "worklet";
      const frames: (Frame | null)[] = [];
      for (const claim of claims) {
        if (claim.page === target.get()) {
          const box = measure(claim.area);
          frames.push(
            box === null
              ? null
              : { x: box.pageX, y: box.pageY, width: box.width, height: box.height },
          );
        }
      }
      if (isInsideAny({ x: event.absoluteX, y: event.absoluteY }, frames)) {
        GestureStateManager.fail(pagerTag.get());
      }
    },
    onActivate: () => {
      "worklet";
      cancelAnimation(offset);
      start.set(offset.get());
    },
    onUpdate: (event) => {
      "worklet";
      if (!isReduceMotion) {
        offset.set(rubberBand(start.get() + event.translationX, -(count - 1) * width, 0));
      }
    },
    onDeactivate: (event) => {
      "worklet";
      const from = width > 0 ? Math.round(-start.get() / width) : target.get();
      const landed = pageAfterRelease({
        from,
        count,
        width,
        translation: event.translationX,
        velocity: event.velocityX,
        isReduceMotion,
      });
      if (isReduceMotion && landed.page === from) {
        return;
      }
      settle(landed.page, landed.isFlick ? FLICK : SETTLE, event.velocityX);
      // A swipe that caught a spring can land back where it began, away from the page React holds.
      scheduleOnRN(report, landed.page);
    },
  });
  useEffect(() => {
    pagerTag.set(pan.handlerTag);
  }, [pan.handlerTag, pagerTag]);

  const trackStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: offset.get() }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return (
    <GestureDetector gesture={pan}>
      <View
        className={cn("flex-1 overflow-hidden", className) ?? ""}
        onLayout={onLayout}
        {...(testID === undefined ? {} : { testID })}>
        {width > 0 && (
          <Animated.View className="flex-1 flex-row" style={[{ width: width * count }, trackStyle]}>
            {pages.map((content, index) => (
              <View
                key={isValidElement(content) && content.key !== null ? content.key : index}
                style={{ width }}
                accessibilityElementsHidden={index !== page}
                importantForAccessibility={index === page ? "auto" : "no-hide-descendants"}>
                {content}
              </View>
            ))}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}
