import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { ViewInstance } from "react-native";

/** What `inset-x-15` keeps the title from each edge: a 44 pt button and the 8 pt on either side. */
const TITLE_INSET = 60;
/** Between the title and a view that reaches further in than `TITLE_INSET`. */
const TITLE_GAP = 8;
/** A view that comes this near the row's middle is layout, such as one half of a split row. */
const MIDDLE_REACH = 8;

type RowView = Pick<ViewInstance, "children" | "getBoundingClientRect">;

/** How far in from an edge of the row its views reach, from whichever edge is further. */
function reachIntoRow(row: RowView): number {
  const { x: start, width } = row.getBoundingClientRect();
  const end = start + width;
  const middle = start + width / 2;
  let reach = 0;
  const visit = (view: RowView) => {
    for (const child of Array.from(view.children)) {
      const { x, width: childWidth } = child.getBoundingClientRect();
      const childEnd = x + childWidth;
      const isLayout =
        childWidth === 0 || (x < middle + MIDDLE_REACH && childEnd > middle - MIDDLE_REACH);
      if (isLayout) {
        visit(child);
      } else if (childEnd > start && x < end) {
        reach = Math.max(reach, childEnd <= middle ? childEnd - start : end - x);
      }
    }
  };
  if (width > 0) {
    visit(row);
  }
  return reach;
}

export type TitleClearance = {
  /** On the view that holds the row, with `onRowLayout`. */
  rowRef: RefObject<ViewInstance | null>;
  onRowLayout: () => void;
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
    if (rowRef.current === null) {
      return;
    }
    const reach = Math.round(reachIntoRow(rowRef.current));
    setClearance(reach > TITLE_INSET ? reach + TITLE_GAP : undefined);
  }, []);

  // Each render may bring another row, and Fabric has laid it out by the time a layout effect runs.
  useLayoutEffect(measure);

  return { rowRef, onRowLayout: measure, clearance };
}
