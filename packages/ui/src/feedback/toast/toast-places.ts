export type ToastPlace = {
  /** In points over the window's bottom edge. */
  readonly bottom: number;
  /** Whether it is over a view the app pinned, not over the end of a frame. */
  readonly isPinned: boolean;
};

/**
 * Where toasts stand, and how tall the ones that are up are. A place is known by its report alone,
 * so a screen that leaves late takes back only its own.
 */
export type ToastPlaces = {
  /** Says a place; returns what takes it back. */
  report: (place: ToastPlace) => () => void;
  /** The highest place said now, or `undefined` while no screen says one. */
  readPlace: () => ToastPlace | undefined;
  /** Says how tall the tallest toast at the bottom is, or 0 with none up. */
  setHeight: (height: number) => void;
  readHeight: () => number;
  subscribe: (listener: () => void) => () => void;
};

export function createToastPlaces(): ToastPlaces {
  const places = new Set<ToastPlace>();
  const listeners = new Set<() => void>();
  let toastHeight = 0;

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    report: (place) => {
      // A copy, so that two reports of one place are two.
      const own = { ...place };
      places.add(own);
      notify();
      return () => {
        places.delete(own);
        notify();
      };
    },
    readPlace: () => {
      let highest: ToastPlace | undefined;
      for (const place of places) {
        // Of two as high, the pinned one.
        const isHigher =
          highest === undefined ||
          place.bottom > highest.bottom ||
          (place.bottom === highest.bottom && place.isPinned);
        highest = isHigher ? place : highest;
      }
      return highest;
    },
    setHeight: (height) => {
      if (height !== toastHeight) {
        toastHeight = height;
        notify();
      }
    },
    readHeight: () => toastHeight,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
