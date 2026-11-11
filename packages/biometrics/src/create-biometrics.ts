import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import type { LocalAuthenticationModule } from "./local-authentication-module.ts";

/** The Package's call whose SDK call threw, as on a build without the native module; it resolved `false`. */
export type BiometricsOperation = "canAuthenticate" | "authenticate";

export type BiometricsConfig = {
  /** The app's module: `import * as LocalAuthentication from "expo-local-authentication"`. */
  localAuthentication: LocalAuthenticationModule;
  /** Called with each SDK call that throws; without it, the throw is dropped. */
  onError?: (cause: unknown, context: { operation: BiometricsOperation }) => void;
};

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

export type Biometrics = {
  /** Resolves `true` with the hardware and an enrolled biometric; `false` on a throw. */
  canAuthenticate: () => Promise<boolean>;
  /** Shows the system prompt; resolves `true` only on a success. */
  authenticate: (promptMessage: string) => Promise<boolean>;
  /** `null` while the device answers, then `canAuthenticate()`'s answer. */
  useBiometricAvailability: () => boolean | null;
  /** Covers the app's content while its lock switch is on, and prompts to uncover it. */
  useBiometricLock: (options: BiometricLockOptions) => BiometricLock;
};

/**
 * How long after a prompt iOS is still settling the app back to `active`. Inside it the lock ignores
 * its own sheet; a shorter window re-locks the content the moment it was opened.
 */
const UNLOCK_SETTLE_MS = 300;

function useAvailability(canAuthenticate: () => Promise<boolean>): boolean | null {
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
  }, [canAuthenticate]);

  return isAvailable;
}

function useLock(
  authenticate: (promptMessage: string) => Promise<boolean>,
  { promptMessage, isEnabled }: BiometricLockOptions,
): BiometricLock {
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

      const isUnlocked = await authenticate(promptMessage).finally(() => {
        setIsPrompting(false);
        setTimeout(() => {
          isPromptBusyRef.current = false;
        }, UNLOCK_SETTLE_MS);
      });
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
  }, [authenticate, promptMessage]);

  return { isLocked, isPrompting, unlock: () => unlockRef.current?.() };
}

/** Biometric unlock over the app's own expo-local-authentication module. */
export function createBiometrics(config: BiometricsConfig): Biometrics {
  const { localAuthentication } = config;

  // A throw from the app's `onError` has no one to report to: a later task hands it to the global
  // handler, and the call still reads `false` (ADR 0007).
  const report = (cause: unknown, operation: BiometricsOperation) => {
    try {
      config.onError?.(cause, { operation });
    } catch (thrown) {
      setTimeout(() => {
        throw thrown;
      }, 0);
    }
  };

  // A throw reads as `false`: the app leaves its content open, the safe way to be wrong.
  const canAuthenticate = async () => {
    try {
      const [hasHardware, isEnrolled] = await Promise.all([
        localAuthentication.hasHardwareAsync(),
        localAuthentication.isEnrolledAsync(),
      ]);
      return hasHardware && isEnrolled;
    } catch (cause) {
      report(cause, "canAuthenticate");
      return false;
    }
  };

  // The passcode stays a fallback, so a person whose face is not recognised is never locked out.
  const authenticate = async (promptMessage: string) => {
    try {
      const result = await localAuthentication.authenticateAsync({
        promptMessage,
        disableDeviceFallback: false,
      });
      return result.success;
    } catch (cause) {
      report(cause, "authenticate");
      return false;
    }
  };

  return {
    canAuthenticate,
    authenticate,
    useBiometricAvailability: () => useAvailability(canAuthenticate),
    useBiometricLock: (options) => useLock(authenticate, options),
  };
}
