import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

import { WINDOW } from "./react-native.tsx";

/** The native scroll event, as Reanimated hands it to a worklet: no `nativeEvent` wrap. */
export type ScrollEvent = { contentOffset: { x: number; y: number } };

type Scroller = {
  onScroll?: ((event: ScrollEvent) => void) | undefined;
  onContentSizeChange?: ((width: number, height: number) => void) | undefined;
};

const scrollers = new WeakMap<Element, Scroller>();

const scrollerOf = (element: Element): Scroller => {
  const scroller = scrollers.get(element);
  if (scroller === undefined) {
    throw new Error("not a scroll view");
  }
  return scroller;
};

/** Ties `element` to the handlers `scrollContent` and `resizeContent` fire. */
export function registerScroller(element: Element, scroller: Scroller): void {
  scrollers.set(element, scroller);
}

/** What iOS does as the person drags the scroll view drawn as `element` to `y`. */
export function scrollContent(element: Element, y: number): void {
  scrollerOf(element).onScroll?.({ contentOffset: { x: 0, y } });
}

/** What iOS does once the content of the scroll view drawn as `element` lays out `height` tall. */
export function resizeContent(element: Element, height: number): void {
  scrollerOf(element).onContentSizeChange?.(WINDOW.width, height);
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
