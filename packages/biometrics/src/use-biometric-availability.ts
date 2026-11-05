import { useEffect, useState } from "react";

/** The hook over the app's `canAuthenticate`. */
export function createUseBiometricAvailability(
  canAuthenticate: () => Promise<boolean>,
): () => boolean | null {
  return function useBiometricAvailability() {
    const [isAvailable, setIsAvailable] = useState<boolean | null>(null);

    useEffect(() => {
      let isMounted = true;
      // Only a throw from the app's `onError` rejects, which reads as "no".
      void canAuthenticate()
        .catch(() => false)
        .then((answer) => {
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
