import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { useBiometricAvailability } from "#src/index.ts";
import { fakeLocalAuthentication } from "#src/testing/index.ts";

describe("useBiometricAvailability", () => {
  it("is null while the device answers, then true", async () => {
    const { result } = renderHook(() => useBiometricAvailability());

    expect(result.current).toBeNull();
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("is false on a device with nothing enrolled", async () => {
    fakeLocalAuthentication.isEnrolledAsync = () => Promise.resolve(false);

    const { result } = renderHook(() => useBiometricAvailability());

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it("is false when the SDK throws", async () => {
    fakeLocalAuthentication.hasHardwareAsync = () => Promise.reject(new Error("unavailable"));

    const { result } = renderHook(() => useBiometricAvailability());

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });
});
