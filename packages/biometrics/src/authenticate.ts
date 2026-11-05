import * as LocalAuthentication from "expo-local-authentication";

/**
 * Hardware and an enrolled biometric: a sensor with nothing enrolled can never pass the prompt. A
 * throw reads as `false`, so the app leaves its content open, the safe way to be wrong.
 */
export async function canAuthenticate(): Promise<boolean> {
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

/**
 * `true` only on a success: a cancel, a failed match and a throw are all "not now". The device
 * passcode stays a fallback, so a person whose face is not recognised is never locked out.
 */
export async function authenticate(promptMessage: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}
