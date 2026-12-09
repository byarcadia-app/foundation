import { useImperativeHandle } from "react";
import type { ReactElement, ReactNode, Ref } from "react";
import type { ViewStyle } from "react-native";
import type {
  FocusedInputLayoutChangedEvent,
  KeyboardControllerEvents,
  KeyboardEventData,
} from "react-native-keyboard-controller";

import { WINDOW, hostRef, useHostElement } from "./react-native.tsx";
import type { LayoutEvent } from "./react-native.tsx";
import { makeMutable } from "./reanimated.ts";

export type RenderedScrollView = {
  className?: string | undefined;
  contentContainerClassName?: string | undefined;
  contentContainerStyle?: ViewStyle | undefined;
  bottomOffset?: number | undefined;
};

/** The props of every `KeyboardAwareScrollView` rendered, in order. */
export const renderedScrollViews: RenderedScrollView[] = [];

/** The native scroll event, as Reanimated hands it to a worklet: no `nativeEvent` wrap. */
type ScrollEvent = { contentOffset: { x: number; y: number } };

type ScrollViewProps = RenderedScrollView & {
  children?: ReactNode;
  ref?: Ref<unknown>;
  onScroll?: ((event: ScrollEvent) => void) | undefined;
  onLayout?: ((event: LayoutEvent) => void) | undefined;
  onContentSizeChange?: ((width: number, height: number) => void) | undefined;
};

type ScrollTarget = { y: number; animated?: boolean };

/** Every `scrollTo` a scroll view's ref took, in order. */
export const scrolledTo: ScrollTarget[] = [];

type Scroller = Pick<ScrollViewProps, "onScroll" | "onContentSizeChange">;

const scrollers = new WeakMap<Element, Scroller>();

const scrollerOf = (element: Element): Scroller => {
  const scroller = scrollers.get(element);
  if (scroller === undefined) {
    throw new Error("not a scroll view");
  }
  return scroller;
};

/** What iOS does as the person drags the scroll view drawn as `element` to `y`. */
export function scrollContent(element: Element, y: number): void {
  scrollerOf(element).onScroll?.({ contentOffset: { x: 0, y } });
}

/** What iOS does once the content of the scroll view drawn as `element` lays out `height` tall. */
export function resizeContent(element: Element, height: number): void {
  scrollerOf(element).onContentSizeChange?.(WINDOW.width, height);
}

/**
 * A scroll view drawn as two `div`s: the view, and its content container with that one's classes
 * and style. `scrollTo` lands at once and fires `onScroll`. The library's own scroll toward the
 * caret never runs: a test moves the content itself with `scrollContent`.
 */
export function KeyboardAwareScrollView({
  children,
  ref,
  className,
  contentContainerClassName,
  contentContainerStyle,
  bottomOffset,
  onScroll,
  onLayout,
  onContentSizeChange,
}: ScrollViewProps): ReactElement {
  renderedScrollViews.push({
    className,
    contentContainerClassName,
    contentContainerStyle,
    bottomOffset,
  });
  const host = useHostElement(onLayout, undefined);
  useImperativeHandle(ref, () => ({
    getNativeScrollRef: () => ({ measureInWindow: host.measureInWindow }),
    scrollTo: (target: ScrollTarget) => {
      scrolledTo.push(target);
      onScroll?.({ contentOffset: { x: 0, y: target.y } });
    },
  }));
  return (
    <div
      ref={(node) => {
        host.attach(node);
        if (node !== null) {
          scrollers.set(node, { onScroll, onContentSizeChange });
        }
      }}
      data-testid="scroll-view"
      className={className}>
      <div ref={hostRef(undefined, contentContainerStyle)} className={contentContainerClassName}>
        {children}
      </div>
    </div>
  );
}

export type RenderedStickyView = { className?: string; offset?: { opened?: number } };

/** The props of every `KeyboardStickyView` rendered, in order. */
export const renderedStickyViews: RenderedStickyView[] = [];

type StickyViewProps = RenderedStickyView & {
  children?: ReactNode;
  style?: ViewStyle | undefined;
  onLayout?: (event: LayoutEvent) => void;
};

export function KeyboardStickyView({
  children,
  style,
  onLayout,
  ...props
}: StickyViewProps): ReactElement {
  renderedStickyViews.push(props);
  return (
    <div ref={hostRef(onLayout, style)} className={props.className}>
      {children}
    </div>
  );
}

/** How far the keyboard is up, 0 to 1, and its height, negative while up, as the library animates them. */
const keyboardAnimation = { progress: makeMutable(0), height: makeMutable(0) };

export function useReanimatedKeyboardAnimation(): typeof keyboardAnimation {
  return keyboardAnimation;
}

const focusedInput = makeMutable<FocusedInputLayoutChangedEvent | null>(null);

export function useReanimatedFocusedInput(): {
  input: typeof focusedInput;
  update: () => Promise<void>;
} {
  return { input: focusedInput, update: () => Promise.resolve() };
}

/** A text field inset 16 pt from each window edge, one line tall. */
const FIELD_INSET = 16;
const FIELD_HEIGHT = 44;

/** What the library reports once the person taps a field whose top sits at `absoluteY` in the window. */
export function focusInput(absoluteY: number): void {
  focusedInput.set({
    target: 1,
    parentScrollViewTarget: 2,
    layout: {
      x: 0,
      y: absoluteY,
      width: WINDOW.width - 2 * FIELD_INSET,
      height: FIELD_HEIGHT,
      absoluteX: FIELD_INSET,
      absoluteY,
    },
  });
}

type KeyboardListener = (event: KeyboardEventData) => void;

const keyboardListeners = new Map<KeyboardControllerEvents, Set<KeyboardListener>>();

export const KeyboardEvents = {
  addListener: (event: KeyboardControllerEvents, listener: KeyboardListener) => {
    const forEvent = keyboardListeners.get(event) ?? new Set();
    forEvent.add(listener);
    keyboardListeners.set(event, forEvent);
    return {
      remove: () => {
        forEvent.delete(listener);
      },
    };
  },
};

const emit = (event: KeyboardControllerEvents, height: number) => {
  const data: KeyboardEventData = {
    height,
    duration: 250,
    timestamp: 0,
    target: 1,
    type: "default",
    appearance: "light",
  };
  for (const listener of keyboardListeners.get(event) ?? []) {
    listener(data);
  }
};

/** What iOS does as the keyboard starts to rise, `height` points tall: it ends up at once. */
export function showKeyboard(height: number): void {
  keyboardAnimation.progress.set(1);
  keyboardAnimation.height.set(-height);
  emit("keyboardWillShow", height);
}

/**
 * What iOS sends once the keyboard is up. Apart from `showKeyboard`, so a test first moves its
 * views where the scroll took them: placed frames stay where the test put them.
 */
export function settleKeyboard(height: number): void {
  emit("keyboardDidShow", height);
}

/** What iOS does as the keyboard starts to fall: it ends down at once. */
export function hideKeyboard(): void {
  keyboardAnimation.progress.set(0);
  keyboardAnimation.height.set(0);
  emit("keyboardWillHide", 0);
}
