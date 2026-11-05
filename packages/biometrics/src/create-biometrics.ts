import { createUseBiometricAvailability } from "./use-biometric-availability.ts";
import { createUseBiometricLock } from "./use-biometric-lock.ts";
import type { BiometricLock, BiometricLockOptions } from "./use-biometric-lock.ts";

/** The calls the Package makes on the app's expo-local-authentication module, which it passes in whole. */
export type LocalAuthenticationModule = {
  hasHardwareAsync: () => Promise<boolean>;
  isEnrolledAsync: () => Promise<boolean>;
  authenticateAsync: (options: {
    promptMessage: string;
    disableDeviceFallback: boolean;
  }) => Promise<{ success: boolean }>;
};

/** A call of the Package whose SDK call threw, as on a build without the native module. */
export type BiometricsError = {
  /** The Package's call, which resolved `false`. */
  readonly call: "canAuthenticate" | "authenticate";
  /** What expo-local-authentication threw. */
  readonly cause: unknown;
};

export type BiometricsConfig = {
  /** The app's module: `import * as LocalAuthentication from "expo-local-authentication"`. */
  localAuthentication: LocalAuthenticationModule;
  /** Called with each SDK call that throws; without it, the throw is dropped. */
  onError?: (error: BiometricsError) => void;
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

/** Biometric unlock over the app's own expo-local-authentication module. */
export function createBiometrics(config: BiometricsConfig): Biometrics {
  const { localAuthentication } = config;

  // A throw reads as `false`: the app leaves its content open, the safe way to be wrong.
  const canAuthenticate = async () => {
    try {
      const [hasHardware, isEnrolled] = await Promise.all([
        localAuthentication.hasHardwareAsync(),
        localAuthentication.isEnrolledAsync(),
      ]);
      return hasHardware && isEnrolled;
    } catch (cause) {
      config.onError?.({ call: "canAuthenticate", cause });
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
      config.onError?.({ call: "authenticate", cause });
      return false;
    }
  };

  return {
    canAuthenticate,
    authenticate,
    useBiometricAvailability: createUseBiometricAvailability(canAuthenticate),
    useBiometricLock: createUseBiometricLock(authenticate),
  };
}
