import type { LocalAuthenticationModule } from "#src/index.ts";

/** A device with the hardware and an enrolled biometric, whose prompt succeeds; a test assigns a call. */
export function createFakeLocalAuthentication(): LocalAuthenticationModule {
  return {
    hasHardwareAsync: () => Promise.resolve(true),
    isEnrolledAsync: () => Promise.resolve(true),
    authenticateAsync: () => Promise.resolve({ success: true }),
  };
}
