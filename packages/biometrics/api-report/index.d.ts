/**
 * Hardware and an enrolled biometric: a sensor with nothing enrolled can never pass the prompt. A
 * throw reads as `false`, so the app leaves its content open, the safe way to be wrong.
 */
export declare function canAuthenticate(): Promise<boolean>;
/**
 * `true` only on a success: a cancel, a failed match and a throw are all "not now". The device
 * passcode stays a fallback, so a person whose face is not recognised is never locked out.
 */
export declare function authenticate(promptMessage: string): Promise<boolean>;
/** `null` while the device answers, then `canAuthenticate()`'s answer. */
export declare function useBiometricAvailability(): boolean | null;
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
export declare function useBiometricLock({ promptMessage, isEnabled }: BiometricLockOptions): BiometricLock;
export type { BiometricLock, BiometricLockOptions };