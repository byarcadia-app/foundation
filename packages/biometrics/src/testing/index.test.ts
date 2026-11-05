import type * as LocalAuthentication from "expo-local-authentication";
import { describe, expect, expectTypeOf, it } from "vite-plus/test";

import * as fake from "#src/testing/index.ts";

describe("the ./testing entry", () => {
  it("is a device with the hardware and an enrolled biometric, whose prompt succeeds", async () => {
    await expect(fake.hasHardwareAsync()).resolves.toBe(true);
    await expect(fake.isEnrolledAsync()).resolves.toBe(true);
    await expect(fake.authenticateAsync({ promptMessage: "Unlock" })).resolves.toEqual({
      success: true,
    });
  });

  it("answers what a test assigns, until the reset", async () => {
    fake.fakeLocalAuthentication.isEnrolledAsync = () => Promise.resolve(false);
    await expect(fake.isEnrolledAsync()).resolves.toBe(false);

    fake.resetFakeLocalAuthentication();

    await expect(fake.isEnrolledAsync()).resolves.toBe(true);
  });

  it("holds expo-local-authentication's signatures", () => {
    expectTypeOf(fake.hasHardwareAsync).toEqualTypeOf<
      typeof LocalAuthentication.hasHardwareAsync
    >();
    expectTypeOf(fake.isEnrolledAsync).toEqualTypeOf<typeof LocalAuthentication.isEnrolledAsync>();
    expectTypeOf(fake.authenticateAsync).toEqualTypeOf<
      typeof LocalAuthentication.authenticateAsync
    >();
  });
});
