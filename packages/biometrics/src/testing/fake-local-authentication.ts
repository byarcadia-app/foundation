import type * as LocalAuthentication from "expo-local-authentication";

/** The SDK calls the Package makes. */
export type FakeLocalAuthentication = Pick<
  typeof LocalAuthentication,
  "hasHardwareAsync" | "isEnrolledAsync" | "authenticateAsync"
>;

const defaults = (): FakeLocalAuthentication => ({
  hasHardwareAsync: () => Promise.resolve(true),
  isEnrolledAsync: () => Promise.resolve(true),
  authenticateAsync: () => Promise.resolve({ success: true }),
});

export const fakeLocalAuthentication: FakeLocalAuthentication = defaults();

export function resetFakeLocalAuthentication(): void {
  Object.assign(fakeLocalAuthentication, defaults());
}

export const hasHardwareAsync: FakeLocalAuthentication["hasHardwareAsync"] = () =>
  fakeLocalAuthentication.hasHardwareAsync();

export const isEnrolledAsync: FakeLocalAuthentication["isEnrolledAsync"] = () =>
  fakeLocalAuthentication.isEnrolledAsync();

export const authenticateAsync: FakeLocalAuthentication["authenticateAsync"] = (options) =>
  fakeLocalAuthentication.authenticateAsync(options);
