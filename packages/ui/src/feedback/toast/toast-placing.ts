import { createContext, useContext, useLayoutEffect, useSyncExternalStore } from "react";
import type { Context } from "react";

import { createToastPlaces } from "./toast-places.ts";
import type { ToastPlace, ToastPlaces } from "./toast-places.ts";

/** Between a toast and what it stands over: HeroUI's own distance from the safe area on iOS. */
export const TOAST_GAP = 6;

/** Between a toast and content scrolled clear of it, over the edge of a toast stacked behind it. */
const ROOM_GAP = 16;

/** What the app hands over of its router, to tell which screen is in front. */
export type ScreenFocus = {
  /** Whether the screen that calls it is in front: expo-router's `useIsFocused`. */
  useIsFocused: () => boolean;
};

/** What `UiProviders` shares with the frames and with the area that holds the toasts. */
export type ToastPlacing = ScreenFocus & {
  places: ToastPlaces;
  /** The app's own `toastInsets.bottom`, for a screen that says no place. */
  fallbackBottom: number | undefined;
};

/** Without the app's `focus` no screen is in front, so none says a place. */
export const NO_PLACING: ToastPlacing = {
  places: createToastPlaces(),
  useIsFocused: () => false,
  fallbackBottom: undefined,
};

export const ToastPlacingContext: Context<ToastPlacing> = createContext(NO_PLACING);

/** Whether the page of a pager shows: every page stays mounted, on a route that is in front. */
export const PageShownContext: Context<boolean> = createContext(true);

function useIsInFront(placing: ToastPlacing): boolean {
  const isPageShown = useContext(PageShownContext);
  return useIsRouteInFront(placing) && isPageShown;
}

function useIsRouteInFront({ useIsFocused }: ToastPlacing): boolean {
  try {
    // It reads one context and throws on every render or on none, so the order of hooks holds.
    // oxlint-disable-next-line react-hooks/rules-of-hooks, react/hooks -- see the line above.
    return useIsFocused();
  } catch {
    // expo-router's hook throws above the routes, where a gate's screen has nothing in front of it.
    return true;
  }
}

/**
 * Says that this screen ends `bottom` points over the window's bottom edge, for as long as it is in
 * front. `undefined` says nothing, as before a view is measured. `isPinned` marks a view of the app.
 */
export function useToastPlace(bottom: number | undefined, isPinned = false): void {
  const placing = useContext(ToastPlacingContext);
  const isInFront = useIsInFront(placing);
  const { places } = placing;

  useLayoutEffect(
    () =>
      isInFront && bottom !== undefined
        ? places.report({ bottom: bottom + TOAST_GAP, isPinned })
        : undefined,
    [places, isInFront, bottom, isPinned],
  );
}

/**
 * The room a scroll view needs under its content, in points, while a toast stands at the bottom of
 * the screen in front; 0 otherwise. `ScreenLayout` and a fitted `SheetFrame` take it themselves: an
 * app's own scroll view passes it as `contentInset={{ bottom }}`.
 */
export function useToastRoom(): number {
  return useToastRoomOver();
}

/**
 * `useToastRoom` for a frame that ends `end` points over the window's bottom edge: it adds how far a
 * button over that end, such as a `fab`, lifts the toast.
 */
export function useToastRoomOver(end?: number): number {
  const { height, place } = useToastInFront();
  const lift = end === undefined || place === undefined ? 0 : place.bottom - TOAST_GAP - end;

  return height > 0 ? height + ROOM_GAP + Math.max(lift, 0) : 0;
}

/**
 * How far over the window's bottom edge content ends clear of the toast on the screen in front; 0
 * with none. A toast over a view the app pinned gives 0 too: that view may be part of the content.
 */
export function useToastLine(): number {
  const { height, place } = useToastInFront();

  return height > 0 && place?.isPinned === false ? place.bottom - TOAST_GAP + height + ROOM_GAP : 0;
}

/** The toast at the bottom of the screen in front: `height` is 0 with none, and on any other screen. */
function useToastInFront(): { height: number; place: ToastPlace | undefined } {
  const placing = useContext(ToastPlacingContext);
  const isInFront = useIsInFront(placing);
  const { subscribe, readHeight, readPlace } = placing.places;
  const height = useSyncExternalStore(subscribe, readHeight);
  const place = useSyncExternalStore(subscribe, readPlace);

  return { height: isInFront ? height : 0, place };
}
