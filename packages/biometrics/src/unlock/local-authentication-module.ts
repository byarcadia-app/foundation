/** The calls the Package makes on the app's expo-local-authentication module, which it passes in whole. */
export type LocalAuthenticationModule = {
  hasHardwareAsync: () => Promise<boolean>;
  isEnrolledAsync: () => Promise<boolean>;
  authenticateAsync: (options: {
    promptMessage: string;
    disableDeviceFallback: boolean;
  }) => Promise<{ success: boolean }>;
};
