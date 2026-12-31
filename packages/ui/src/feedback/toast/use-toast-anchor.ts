import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { Context, RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";

import { useToastPlace } from "./toast-placing.ts";

/** The frame a sheet's views are measured against: React Native cannot see where iOS puts a sheet. */
export type SheetEnd = {
  /** A view that ends where the sheet's own content does. */
  view: RefObject<ViewInstance | null>;
  /** What iOS adds between that end and the window's bottom edge. */
  below: number;
};

/** `null` on a screen that ends at the window's bottom edge. */
export const SheetEndContext: Context<SheetEnd | null> = createContext<SheetEnd | null>(null);

/** The window's top and bottom of `view`, or `null` before it mounts and with a ref with no DOM reads. */
const edgesOf = (view: ViewInstance | null): { top: number; bottom: number } | null =>
  view === null || !("getBoundingClientRect" in view) ? null : view.getBoundingClientRect();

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
  return useToastAnchorIn(useContext(SheetEndContext));
}

/** `useToastAnchor` for a frame, which stands above the context it gives its own content. */
export function useToastAnchorIn(sheet: SheetEnd | null): ToastAnchor {
  const { height: windowHeight } = useWindowDimensions();
  const anchor = useRef<ViewInstance | null>(null);
  const [rise, setRise] = useState<number>();

  const onLayout = useCallback(() => {
    const end = sheet === null ? windowHeight : edgesOf(sheet.view.current)?.bottom;
    const top = edgesOf(anchor.current)?.top;
    setRise(end === undefined || top === undefined ? undefined : end - top);
  }, [sheet, windowHeight]);

  const ref = useCallback(
    (view: ViewInstance | null) => {
      anchor.current = view;
      onLayout();
    },
    [onLayout],
  );

  useToastPlace(rise === undefined ? undefined : rise + (sheet?.below ?? 0));

  return { ref, onLayout };
}
