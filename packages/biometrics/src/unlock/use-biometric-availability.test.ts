import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { appBiometrics } from "#test/app-biometrics.ts";

describe("useBiometricAvailability", () => {
  it("is null while the device answers, then true", async () => {
    const { useBiometricAvailability } = appBiometrics();
    const { result } = renderHook(() => useBiometricAvailability());

    expect(result.current).toBeNull();
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("is false on a device with nothing enrolled", async () => {
    const { useBiometricAvailability, device } = appBiometrics();
    device.isEnrolledAsync = () => Promise.resolve(false);

    const { result } = renderHook(() => useBiometricAvailability());

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it("is false when the SDK throws, and hands the throw to onError", async () => {
    const onError = vi.fn();
    const { useBiometricAvailability, device } = appBiometrics({ onError });
    const cause = new Error("UnavailabilityError");
    device.hasHardwareAsync = () => Promise.reject(cause);

    const { result } = renderHook(() => useBiometricAvailability());

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
    expect(onError).toHaveBeenCalledExactlyOnceWith(cause, { operation: "canAuthenticate" });
  });
});
