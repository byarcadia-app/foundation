import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { ViewInstance } from "react-native";

/** What `inset-x-15` keeps the title from each edge: a 44 pt button and the 8 pt on either side. */
const TITLE_INSET = 60;
/** Between the title and a view that reaches further in than `TITLE_INSET`. */
const TITLE_GAP = 8;
/** A view that comes this near the row's middle is no button to measure whole. */
const MIDDLE_REACH = 8;
/** The most a button spares around what it holds, such as HeroUI's padding on both of its sides. */
const BUTTON_SPARE = 48;
/** Past a FAB's 56 pt and iOS 26's `Switch`; a wider empty view is a spacer or a backdrop. */
const WIDEST_BARE_CONTROL = 72;

type RowView = Pick<ViewInstance, "children" | "getBoundingClientRect" | "textContent">;

/** The width from the leftmost to the rightmost of `views`; 0 where none has one. */
function spanOf(views: RowView[]): number {
  const frames = views.map((view) => view.getBoundingClientRect()).filter(({ width }) => width > 0);
  if (frames.length === 0) {
    return 0;
  }
  return (
    Math.max(...frames.map(({ x, width }) => x + width)) - Math.min(...frames.map(({ x }) => x))
  );
}

/**
 * How far in from an edge of the row its views reach, from whichever edge is further. A view with
 * room to spare around what it holds, or at the row's middle, is layout: what is inside counts.
 */
function reachIntoRow(row: RowView): number {
  const { x: start, width } = row.getBoundingClientRect();
  const end = start + width;
  const middle = start + width / 2;
  let reach = 0;
  const visit = (view: RowView) => {
    for (const child of Array.from(view.children)) {
      const { x, width: childWidth } = child.getBoundingClientRect();
      const childEnd = x + childWidth;
      const inside = Array.from(child.children);
      const isAtMiddle = x < middle + MIDDLE_REACH && childEnd > middle - MIDDLE_REACH;
      const isLayout =
        inside.length > 0 && (isAtMiddle || childWidth - spanOf(inside) > BUTTON_SPARE);
      if (childWidth === 0 || isLayout) {
        visit(child);
        continue;
      }
      // A label counts wherever it reaches; an empty view only as a control off the middle.
      const isBare = inside.length === 0 && child.textContent === "";
      const isCounted = !isBare || (!isAtMiddle && childWidth <= WIDEST_BARE_CONTROL);
      if (isCounted && childEnd > start && x < end) {
        reach = Math.max(reach, Math.min(childEnd - start, end - x));
      }
    }
  };
  if (width > 0) {
    visit(row);
  }
  return reach;
}

export type TitleClearance = {
  /** On the view that holds the row, with `measureRow` as its `onLayout`. */
  rowRef: RefObject<ViewInstance | null>;
  measureRow: () => void;
  /** The title's distance from each edge; `undefined` where `TITLE_INSET` keeps it clear. */
  clearance: number | undefined;
};

/**
 * Keeps a centred title clear of what stands in the row. It reads the row's views rather than take
 * a prop, so any button, of the Package's or the app's, counts.
 */
export function useTitleClearance(): TitleClearance {
  const rowRef = useRef<ViewInstance>(null);
  const [clearance, setClearance] = useState<number>();

  const measure = useCallback(() => {
    const row = rowRef.current;
    // React Native's Jest preset hands a ref with no DOM reads; the title keeps its 60 pt there.
    if (row === null || !("getBoundingClientRect" in row)) {
      return;
    }
    const reach = Math.round(reachIntoRow(row));
    setClearance(reach > TITLE_INSET ? reach + TITLE_GAP : undefined);
  }, []);

  // Each render may bring another row, and Fabric has laid it out by the time a layout effect runs.
  useLayoutEffect(measure);

  return { rowRef, measureRow: measure, clearance };
}
