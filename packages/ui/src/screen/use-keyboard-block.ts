import { createContext, useContext, useEffect, useRef } from "react";
import type { Context, RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";
import { KeyboardEvents, useReanimatedFocusedInput } from "react-native-keyboard-controller";
import type {
  KeyboardAwareScrollViewRef,
  KeyboardEventData,
} from "react-native-keyboard-controller";
import { makeMutable, useSharedValue, withTiming } from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

/** Outside a layout with a `keyboardBlock` nothing squeezes a field, and it reads this zero. */
const NO_SQUEEZE = makeMutable(0);

/** How many points the open keyboard takes from the block's field, so the block still fits. */
export const KeyboardSqueezeContext: Context<SharedValue<number>> =
  createContext<SharedValue<number>>(NO_SQUEEZE);

/** The points a field inside `ScreenLayout`'s `keyboardBlock` gives up while the keyboard is up. */
export function useKeyboardSqueeze(): SharedValue<number> {
  return useContext(KeyboardSqueezeContext);
}

type BlockGeometry = {
  scrollRef: RefObject<KeyboardAwareScrollViewRef | null>;
  scrollY: SharedValue<number>;
  /** What covers the scroll view's top edge: a floating header's height, or nothing. */
  topCover: number;
  /** What covers the band over the keyboard: the lifted footer and its fade, or the gap alone. */
  bottomCover: number;
};

/**
 * Scrolls the block holding the focused input whole into the band between the chrome and the
 * lifted footer, squeezing its field where the band is shorter. The library tracks only the caret,
 * and a tall field keeps its lower half under the keyboard without this; `keyboardDidShow` repeats.
 */
export function useKeyboardBlock(
  block: RefObject<ViewInstance | null> | undefined,
  { scrollRef, scrollY, topCover, bottomCover }: BlockGeometry,
): SharedValue<number> {
  const squeeze = useSharedValue(0);
  const { height: windowHeight } = useWindowDimensions();
  const { input: focusedInput } = useReanimatedFocusedInput();
  // Counts the falls of the keyboard: native answers `measureInWindow` on a later task, and an
  // answer to a measure asked before a fall must not squeeze the block again once the keyboard is down.
  const falls = useRef(0);

  useEffect(() => {
    if (block === undefined) {
      return;
    }

    const reveal = ({ height: keyboard, duration }: KeyboardEventData) => {
      const inputTop = focusedInput.get()?.layout.absoluteY;
      const node = block.current;
      const scrollView = scrollRef.current;
      const scrollHost = scrollView?.getNativeScrollRef() ?? null;
      const fallsAtAsk = falls.current;

      if (inputTop === undefined || node === null || scrollView === null || scrollHost === null) {
        return;
      }

      scrollHost.measureInWindow((_scrollX, scrollTop) => {
        // React Native calls `measureInWindow` back with `(x, y, width, height)`.
        // oxlint-disable-next-line max-params
        node.measureInWindow((_x, top, _width, height) => {
          if (fallsAtAsk !== falls.current || inputTop < top || inputTop >= top + height) {
            return;
          }

          const visibleTop = scrollTop + topCover;
          const visibleBottom = windowHeight - keyboard - bottomCover;
          const whole = height + squeeze.get();
          const nextSqueeze = Math.max(whole - (visibleBottom - visibleTop), 0);
          const delta = Math.min(top + whole - nextSqueeze - visibleBottom, top - visibleTop);

          squeeze.set(withTiming(nextSqueeze, { duration }));

          if (delta > 0) {
            scrollView.scrollTo({ y: scrollY.get() + delta, animated: true });
          }
        });
      });
    };

    const subscriptions = [
      KeyboardEvents.addListener("keyboardWillShow", reveal),
      KeyboardEvents.addListener("keyboardDidShow", reveal),
      KeyboardEvents.addListener("keyboardWillHide", ({ duration }) => {
        falls.current += 1;
        squeeze.set(withTiming(0, { duration }));
      }),
    ];

    return () => {
      for (const subscription of subscriptions) {
        subscription.remove();
      }
    };
  }, [block, scrollRef, scrollY, topCover, bottomCover, windowHeight, squeeze, focusedInput]);

  return squeeze;
}
