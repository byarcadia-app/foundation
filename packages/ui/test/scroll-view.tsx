import type { ReactElement, ReactNode } from "react";
import type { ViewStyle } from "react-native";

import { hostRef } from "./react-native.tsx";
import { registerScroller, scrollEventAt } from "./scrollers.ts";

export type ScrollProps = {
  contentContainerClassName?: string;
  contentContainerStyle?: ViewStyle | undefined;
  contentInsetAdjustmentBehavior?: string;
  scrollEventThrottle?: number;
  showsVerticalScrollIndicator?: boolean;
  testID?: string;
  /** A worklet, which reads the native event, or a plain handler, which reads `nativeEvent`. */
  onScroll?: ((event: ReturnType<typeof scrollEventAt>) => void) | undefined;
};

/** The attributes and the ref that draw a scroll view's iOS props and wire its `onScroll`. */
export function scrollerProps(
  {
    contentInsetAdjustmentBehavior,
    scrollEventThrottle,
    showsVerticalScrollIndicator,
    testID,
    onScroll,
  }: ScrollProps,
  defaultTestId: string,
) {
  return {
    ref: (node: Element | null) => {
      if (node !== null) {
        registerScroller(node, {
          onScroll:
            onScroll === undefined
              ? undefined
              : ({ contentOffset }) => {
                  onScroll(scrollEventAt(contentOffset.y));
                },
        });
      }
    },
    "data-testid": testID ?? defaultTestId,
    "data-content-inset-adjustment": contentInsetAdjustmentBehavior,
    "data-scroll-event-throttle": scrollEventThrottle,
    "data-shows-vertical-scroll-indicator": showsVerticalScrollIndicator,
  };
}

/** `Animated.ScrollView`, drawn as two `div`s: the view and its content container. */
export function ScrollView({
  children,
  ...props
}: ScrollProps & { children?: ReactNode }): ReactElement {
  return (
    <div {...scrollerProps(props, "scroll-view")}>
      <div
        className={props.contentContainerClassName}
        ref={hostRef(undefined, props.contentContainerStyle)}>
        {children}
      </div>
    </div>
  );
}
