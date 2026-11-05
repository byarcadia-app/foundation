// The fake SDK: a Consumer App's test config points `expo-local-authentication` here.
export {
  authenticateAsync,
  fakeLocalAuthentication,
  hasHardwareAsync,
  isEnrolledAsync,
  resetFakeLocalAuthentication,
  type FakeLocalAuthentication,
} from "#src/testing/fake-local-authentication.ts";
