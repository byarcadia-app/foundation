/*
 * The declarations of expo-local-authentication 58.0.3, from its `build/LocalAuthentication.d.ts` and
 * `build/LocalAuthentication.types.d.ts`, without doc comments or the deprecated `SecurityLevel.BIOMETRIC`
 * alias; installing the SDK would bring all of `expo`.
 */
type LocalAuthenticationResult =
  | { success: true }
  | { success: false; error: LocalAuthenticationError; warning?: string };

declare enum AuthenticationType {
  FINGERPRINT = 1,
  FACIAL_RECOGNITION = 2,
  IRIS = 3,
}

declare enum SecurityLevel {
  NONE = 0,
  SECRET = 1,
  BIOMETRIC_WEAK = 2,
  BIOMETRIC_STRONG = 3,
}

type BiometricsSecurityLevel = "weak" | "strong";

type LocalAuthenticationOptions = {
  promptMessage?: string;
  promptSubtitle?: string;
  promptDescription?: string;
  cancelLabel?: string;
  disableDeviceFallback?: boolean;
  requireConfirmation?: boolean;
  biometricsSecurityLevel?: BiometricsSecurityLevel;
  fallbackLabel?: string;
};

type LocalAuthenticationError =
  | "not_enrolled"
  | "user_cancel"
  | "app_cancel"
  | "not_available"
  | "lockout"
  | "no_space"
  | "timeout"
  | "unable_to_process"
  | "unknown"
  | "system_cancel"
  | "user_fallback"
  | "invalid_context"
  | "passcode_not_set"
  | "authentication_failed";

declare function hasHardwareAsync(): Promise<boolean>;
declare function supportedAuthenticationTypesAsync(): Promise<AuthenticationType[]>;
declare function isEnrolledAsync(): Promise<boolean>;
declare function getEnrolledLevelAsync(): Promise<SecurityLevel>;
declare function authenticateAsync(
  options?: LocalAuthenticationOptions,
): Promise<LocalAuthenticationResult>;
declare function cancelAuthenticate(): Promise<void>;

/** `typeof LocalAuthentication` for `import * as LocalAuthentication from "expo-local-authentication"`. */
export type ExpoLocalAuthentication = {
  AuthenticationType: typeof AuthenticationType;
  SecurityLevel: typeof SecurityLevel;
  hasHardwareAsync: typeof hasHardwareAsync;
  supportedAuthenticationTypesAsync: typeof supportedAuthenticationTypesAsync;
  isEnrolledAsync: typeof isEnrolledAsync;
  getEnrolledLevelAsync: typeof getEnrolledLevelAsync;
  authenticateAsync: typeof authenticateAsync;
  cancelAuthenticate: typeof cancelAuthenticate;
};
