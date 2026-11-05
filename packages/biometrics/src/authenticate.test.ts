import { describe, expect, it, vi } from "vite-plus/test";

import { authenticate, canAuthenticate } from "#src/index.ts";
import { fakeLocalAuthentication } from "#src/testing/index.ts";

describe("canAuthenticate", () => {
  it("is true with the hardware and an enrolled biometric", async () => {
    await expect(canAuthenticate()).resolves.toBe(true);
  });

  it("is false with the hardware but nothing enrolled", async () => {
    fakeLocalAuthentication.isEnrolledAsync = () => Promise.resolve(false);

    await expect(canAuthenticate()).resolves.toBe(false);
  });

  it("is false without the hardware", async () => {
    fakeLocalAuthentication.hasHardwareAsync = () => Promise.resolve(false);

    await expect(canAuthenticate()).resolves.toBe(false);
  });

  it("is false when the SDK throws, as on a build without its native module", async () => {
    fakeLocalAuthentication.hasHardwareAsync = () => Promise.reject(new Error("unavailable"));

    await expect(canAuthenticate()).resolves.toBe(false);
  });
});

describe("authenticate", () => {
  it("is true on a success, prompting with the app's text and the passcode as a fallback", async () => {
    const prompt = vi.spyOn(fakeLocalAuthentication, "authenticateAsync");

    await expect(authenticate("Unlock your journal")).resolves.toBe(true);
    expect(prompt).toHaveBeenCalledWith({
      promptMessage: "Unlock your journal",
      disableDeviceFallback: false,
    });
  });

  it("is false when the person cancels", async () => {
    fakeLocalAuthentication.authenticateAsync = () =>
      Promise.resolve({ success: false, error: "user_cancel" });

    await expect(authenticate("Unlock your journal")).resolves.toBe(false);
  });

  it("is false when the SDK throws", async () => {
    fakeLocalAuthentication.authenticateAsync = () => Promise.reject(new Error("unavailable"));

    await expect(authenticate("Unlock your journal")).resolves.toBe(false);
  });
});
