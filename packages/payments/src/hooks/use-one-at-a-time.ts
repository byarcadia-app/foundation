import { useRef, useState } from "react";

interface OneAtATime {
  isBusy: boolean;
  /** Runs `action` unless another one runs; a call meanwhile does nothing. */
  run: (action: () => Promise<void>) => Promise<void>;
}

/** Keeps a screen to one store action at a time, such as one purchase or one restore. */
export const useOneAtATime = (): OneAtATime => {
  const [isBusy, setIsBusy] = useState(false);
  // A ref as well as state: two taps in one frame both run before `isBusy` renders.
  const isInFlight = useRef(false);

  const run = async (action: () => Promise<void>) => {
    if (isInFlight.current) {
      return;
    }

    isInFlight.current = true;
    setIsBusy(true);

    try {
      await action();
    } finally {
      isInFlight.current = false;
      setIsBusy(false);
    }
  };

  return { isBusy, run };
};
