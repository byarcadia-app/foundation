import { useEffect, useState } from "react";

/** The hook over the app's `canAuthenticate`. */
export function createUseBiometricAvailability(
  canAuthenticate: () => Promise<boolean>,
): () => boolean | null {
  return function useBiometricAvailability() {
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
  };
}
