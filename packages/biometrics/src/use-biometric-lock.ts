import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

export type BiometricLockOptions = {
  /** What the system prompt says, in the app's language. */
  promptMessage: string;
  /** Reads the app's lock switch from its storage, synchronously. */
  isEnabled: () => boolean;
};

export type BiometricLock = {
  /** `true` while the app's content stays covered. */
  isLocked: boolean;
  /** `true` while the system prompt is open. */
  isPrompting: boolean;
  /** Opens the prompt again, as from a button on the cover; nothing while one is open. */
  unlock: () => void;
};

/**
 * How long after a prompt iOS is still settling the app back to `active`. Inside it the lock ignores
 * its own sheet; a shorter window re-locks the content the moment it was opened.
 */
const UNLOCK_SETTLE_MS = 300;

/** The hook over the app's `authenticate`. */
export function createUseBiometricLock(
  authenticate: (promptMessage: string) => Promise<boolean>,
): (options: BiometricLockOptions) => BiometricLock {
  return function useBiometricLock({ promptMessage, isEnabled }) {
    const [isLocked, setIsLocked] = useState(isEnabled);
    const [isPrompting, setIsPrompting] = useState(false);
    const isLockedRef = useRef(isLocked);
    // From the prompt opening until it has settled: the lock ignores the app's moves and `unlock()`.
    const isPromptBusyRef = useRef(false);
    const unlockRef = useRef<() => void>(null);
    const isEnabledRef = useRef(isEnabled);

    useEffect(() => {
      isEnabledRef.current = isEnabled;
    });

    useEffect(() => {
      const setLocked = (value: boolean) => {
        isLockedRef.current = value;
        setIsLocked(value);
      };

      const unlock = async () => {
        if (isPromptBusyRef.current) {
          return;
        }
        isPromptBusyRef.current = true;
        setIsPrompting(true);

        let isUnlocked = false;
        try {
          isUnlocked = await authenticate(promptMessage);
        } finally {
          // Also after a throw from the app's `onError`: the next prompt must still open.
          setIsPrompting(false);
          setTimeout(() => {
            isPromptBusyRef.current = false;
          }, UNLOCK_SETTLE_MS);
        }
        if (isUnlocked) {
          setLocked(false);
        }
      };

      unlockRef.current = () => void unlock();

      if (isLockedRef.current) {
        void unlock();
      }

      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "inactive" || state === "background") {
          if (!isPromptBusyRef.current && isEnabledRef.current()) {
            setLocked(true);
          }
          return;
        }
        if (state === "active" && isLockedRef.current) {
          void unlock();
        }
      });

      return () => subscription.remove();
    }, [promptMessage]);

    return { isLocked, isPrompting, unlock: () => unlockRef.current?.() };
  };
}
