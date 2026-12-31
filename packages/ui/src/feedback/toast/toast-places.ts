/**
 * Where toasts stand, in points over the window's bottom edge, and how tall the ones that are up
 * are. A place is known by its report alone, so a screen that leaves late takes back only its own.
 */
export type ToastPlaces = {
  /** Says a place, and returns what takes it back. */
  report: (bottom: number) => () => void;
  /** The highest place said now, or `undefined` while no screen says one. */
  readBottom: () => number | undefined;
  /** Says how tall the tallest toast at the bottom is, or 0 with none up. */
  setHeight: (height: number) => void;
  readHeight: () => number;
  subscribe: (listener: () => void) => () => void;
};

export function createToastPlaces(): ToastPlaces {
  const places = new Map<object, number>();
  const listeners = new Set<() => void>();
  let toastHeight = 0;

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    report: (bottom) => {
      const owner = {};
      places.set(owner, bottom);
      notify();
      return () => {
        places.delete(owner);
        notify();
      };
    },
    readBottom: () => (places.size === 0 ? undefined : Math.max(...places.values())),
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
