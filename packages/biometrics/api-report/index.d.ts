/** The calls the Package makes on the app's expo-local-authentication module, which it passes in whole. */
type LocalAuthenticationModule = {
  hasHardwareAsync: () => Promise<boolean>;
  isEnrolledAsync: () => Promise<boolean>;
  authenticateAsync: (options: {
    promptMessage: string;
    disableDeviceFallback: boolean;
  }) => Promise<{
    success: boolean;
  }>;
};
type BiometricLockOptions = {
  /** What the system prompt says, in the app's language. */
  promptMessage: string;
  /** Reads the app's lock switch from its storage, synchronously. */
  isEnabled: () => boolean;
};
type BiometricLock = {
  /** `true` while the app's content stays covered. */
  isLocked: boolean;
  /** `true` while the system prompt is open. */
  isPrompting: boolean;
  /** Opens the prompt again, as from a button on the cover; nothing while one is open. */
  unlock: () => void;
};
/** A call of the Package whose SDK call threw, as on a build without the native module. */
type BiometricsError = {
  /** The Package's call, which resolved `false`. */
  readonly call: "canAuthenticate" | "authenticate";
  /** What expo-local-authentication threw. */
  readonly cause: unknown;
};
type BiometricsConfig = {
  /** The app's module: `import * as LocalAuthentication from "expo-local-authentication"`. */
  localAuthentication: LocalAuthenticationModule;
  /** Called with each SDK call that throws; without it, the throw is dropped. */
  onError?: (error: BiometricsError) => void;
};
type Biometrics = {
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
export declare function createBiometrics(config: BiometricsConfig): Biometrics;
export type { BiometricLock, BiometricLockOptions, Biometrics, BiometricsConfig, BiometricsError, LocalAuthenticationModule };