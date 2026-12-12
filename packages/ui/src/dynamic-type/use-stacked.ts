import { useState } from "react";

/** The slice of React Native's `LayoutChangeEvent` that `onTextLayout` reads, so an `onLayout` takes it. */
export type TextLayoutEvent = { nativeEvent: { layout: { height: number } } };

export type Stacked = {
  /** Whether the group takes its stacked layout. */
  isStacked: boolean;
  /** The group calls it from a layout effect, before the paint, when a value does not fit on one line. */
  onWrap: () => void;
  /**
   * For a text whose height follows the text size and not the group's layout. It tells when the
   * native layout has a new text size; `fontScale` comes sooner.
   */
  onTextLayout: (event: TextLayoutEvent) => void;
};

/**
 * Whether a group of values takes its stacked layout: at the AX sizes, and when one of them does not
 * fit on one line in the tight layout.
 */
export function useStacked(values: readonly string[], isAx: boolean): Stacked {
  const [textHeight, setTextHeight] = useState(0);
  // Other values or another text size may fit again, so they are tried in the tight layout first.
  const tried = [...values, textHeight].join(" ");
  const [wrapped, setWrapped] = useState<string | null>(null);

  return {
    isStacked: isAx || wrapped === tried,
    onWrap: () => {
      setWrapped(tried);
    },
    onTextLayout: (event) => {
      setTextHeight(event.nativeEvent.layout.height);
    },
  };
}
