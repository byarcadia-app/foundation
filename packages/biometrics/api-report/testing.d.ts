import * as LocalAuthentication from "expo-local-authentication";
/** The SDK calls the Package makes. */
type FakeLocalAuthentication = Pick<typeof LocalAuthentication, "hasHardwareAsync" | "isEnrolledAsync" | "authenticateAsync">;
export declare const fakeLocalAuthentication: FakeLocalAuthentication;
export declare function resetFakeLocalAuthentication(): void;
export declare const hasHardwareAsync: FakeLocalAuthentication["hasHardwareAsync"];
export declare const isEnrolledAsync: FakeLocalAuthentication["isEnrolledAsync"];
export declare const authenticateAsync: FakeLocalAuthentication["authenticateAsync"];
export type { FakeLocalAuthentication };