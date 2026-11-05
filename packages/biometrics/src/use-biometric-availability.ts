import { useEffect, useState } from "react";

import { canAuthenticate } from "./authenticate.ts";

/** `null` while the device answers, then `canAuthenticate()`'s answer. */
export function useBiometricAvailability(): boolean | null {
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;
    void canAuthenticate().then((answer) => {
      if (isMounted) {
        setIsAvailable(answer);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return isAvailable;
}
