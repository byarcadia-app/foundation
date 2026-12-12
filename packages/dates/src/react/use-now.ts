import { useEffect, useState } from "react";
import { AppState } from "react-native";

const MINUTE_MS = 60_000;

/**
 * The present, renewed at the turn of each minute and at every return to the foreground, so a
 * screen never shows a time the phone has left. One timer, aligned to the minute, and one `AppState`
 * listener, both removed on unmount.
 */
export function useNow(): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = (): void => {
      const at = new Date();
      setNow(at);
      clearTimeout(timer);
      timer = setTimeout(tick, MINUTE_MS - (at.getTime() % MINUTE_MS));
    };
    tick();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        tick();
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
