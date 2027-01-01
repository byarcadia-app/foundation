import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { Context, RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";

import { useToastPlace } from "./toast-placing.ts";

/** The frame a sheet's views are measured against: React Native cannot see where iOS puts a sheet. */
export type SheetEnd = {
  /** A view that ends where the sheet's own content does. */
  view: RefObject<ViewInstance | null>;
  /** Its height once laid out: what is measured against it is measured again as this changes. */
  height: number | undefined;
  /** What iOS adds between that end and the window's bottom edge. */
  below: number;
  /** How large iOS draws the sheet, 1 but where it floats a sheet as wide as the window. */
  scale: number;
};

/** `null` on a screen that ends at the window's bottom edge. */
export const SheetEndContext: Context<SheetEnd | null> = createContext<SheetEnd | null>(null);

/** The window's box of `view`, or `null` before it mounts and with a ref with no DOM reads. */
export const boxOf = (
  view: ViewInstance | null,
): Pick<DOMRect, "top" | "bottom" | "width" | "height"> | null =>
  view === null || !("getBoundingClientRect" in view) ? null : view.getBoundingClientRect();

/** Where a screen ends in the window: with its sheet, or at the window's own bottom edge. */
export const screenEndOf = (
  sheet: SheetEnd["view"] | null,
  windowHeight: number,
): number | undefined => (sheet === null ? windowHeight : boxOf(sheet.current)?.bottom);

export type ToastAnchor = {
  /** For the view toasts stand above. */
  ref: (view: ViewInstance | null) => void;
  /** For the same view, which moves or grows. */
  onLayout: () => void;
};

/**
 * Keeps toasts above a view pinned outside a footer, such as a button at the bottom of the content:
 * spread it on that view. It counts while the view is mounted and its screen is in front.
 */
export function useToastAnchor(): ToastAnchor {
  return useAnchor(useContext(SheetEndContext), true);
}

/** `useToastAnchor` for a frame, which stands above the context it gives its own content. */
export function useToastAnchorIn(sheet: SheetEnd | null): ToastAnchor {
  return useAnchor(sheet, false);
}

function useAnchor(sheet: SheetEnd | null, isPinned: boolean): ToastAnchor {
  const { height: windowHeight } = useWindowDimensions();
  const anchor = useRef<ViewInstance | null>(null);
  const [rise, setRise] = useState<number>();

  const onLayout = useCallback(() => {
    const end = screenEndOf(sheet?.view ?? null, windowHeight);
    const top = boxOf(anchor.current)?.top;
    setRise(end === undefined || top === undefined ? undefined : end - top);
  }, [sheet, windowHeight]);

  const ref = useCallback(
    (view: ViewInstance | null) => {
      anchor.current = view;
      onLayout();
    },
    [onLayout],
  );

  const { below, scale } = sheet ?? { below: 0, scale: 1 };
  useToastPlace(rise === undefined ? undefined : rise * scale + below, isPinned);

  return { ref, onLayout };
}
