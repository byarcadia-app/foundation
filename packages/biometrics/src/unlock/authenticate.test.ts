import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { appBiometrics } from "#test/app-biometrics.ts";

describe("canAuthenticate", () => {
  it("is true with the hardware and an enrolled biometric", async () => {
    const { canAuthenticate } = appBiometrics();

    await expect(canAuthenticate()).resolves.toBe(true);
  });

  it("is false with the hardware but nothing enrolled", async () => {
    const { canAuthenticate, device } = appBiometrics();
    device.isEnrolledAsync = () => Promise.resolve(false);

    await expect(canAuthenticate()).resolves.toBe(false);
  });

  it("is false without the hardware", async () => {
    const { canAuthenticate, device } = appBiometrics();
    device.hasHardwareAsync = () => Promise.resolve(false);

    await expect(canAuthenticate()).resolves.toBe(false);
  });

  it("is false when the SDK throws, and hands the throw to onError", async () => {
    const onError = vi.fn();
    const { canAuthenticate, device } = appBiometrics({ onError });
    const cause = new Error("UnavailabilityError");
    device.hasHardwareAsync = () => Promise.reject(cause);

    await expect(canAuthenticate()).resolves.toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith(cause, { operation: "canAuthenticate" });
  });

  it("is false on a throw without onError", async () => {
    const { canAuthenticate, device } = appBiometrics();
    device.isEnrolledAsync = () => Promise.reject(new Error("UnavailabilityError"));

    await expect(canAuthenticate()).resolves.toBe(false);
  });
});

describe("an onError that throws", () => {
  const reporterBug = new Error("the reporter failed");

  afterEach(() => {
    vi.useRealTimers();
  });

  it("leaves canAuthenticate false, and rethrows its error on a later task", async () => {
    const { canAuthenticate, device } = appBiometrics({
      onError: () => {
        throw reporterBug;
      },
    });
    device.hasHardwareAsync = () => Promise.reject(new Error("UnavailabilityError"));
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    await expect(canAuthenticate()).resolves.toBe(false);
    expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
  });

  it("leaves authenticate false, and rethrows its error on a later task", async () => {
    const { authenticate, device } = appBiometrics({
      onError: () => {
        throw reporterBug;
      },
    });
    device.authenticateAsync = () => Promise.reject(new Error("UnavailabilityError"));
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    await expect(authenticate("Unlock your journal")).resolves.toBe(false);
    expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
  });
});

describe("authenticate", () => {
  it("is true on a success, prompting with the app's text and the passcode as a fallback", async () => {
    const { authenticate, device } = appBiometrics();
    const prompt = vi.spyOn(device, "authenticateAsync");

    await expect(authenticate("Unlock your journal")).resolves.toBe(true);
    expect(prompt).toHaveBeenCalledWith({
      promptMessage: "Unlock your journal",
      disableDeviceFallback: false,
    });
  });

  it("is false when the person cancels, and reports nothing", async () => {
    const onError = vi.fn();
    const { authenticate, device } = appBiometrics({ onError });
    device.authenticateAsync = () => Promise.resolve({ success: false });

    await expect(authenticate("Unlock your journal")).resolves.toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("is false when the SDK throws, and hands the throw to onError", async () => {
    const onError = vi.fn();
    const { authenticate, device } = appBiometrics({ onError });
    const cause = new Error("UnavailabilityError");
    device.authenticateAsync = () => Promise.reject(cause);

    await expect(authenticate("Unlock your journal")).resolves.toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith(cause, { operation: "authenticate" });
  });
});
