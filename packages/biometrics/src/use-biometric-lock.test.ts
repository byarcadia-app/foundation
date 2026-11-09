import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { appBiometrics } from "#test/app-biometrics.ts";
import { holdPrompts } from "#test/prompt.ts";
import { appStateListenerCount, moveAppTo } from "#test/react-native.ts";

const promptMessage = "Unlock your journal";

/** The app's lock switch, an entry of its storage the test flips. */
function lockSwitch(isOn: boolean) {
  const stored = { isOn };
  return { stored, isEnabled: () => stored.isOn };
}

describe("useBiometricLock", () => {
  it("stays open and asks nothing while the switch is off", () => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(false);

    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    expect(result.current.isLocked).toBe(false);
    expect(prompts.count()).toBe(0);
  });

  it("is locked from the first render while the switch is on, and prompts at once", () => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);

    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    expect(result.current.isLocked).toBe(true);
    expect(result.current.isPrompting).toBe(true);
    expect(prompts.count()).toBe(1);
  });

  it("unlocks on a success", async () => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    await act(async () => {
      prompts.succeed();
    });

    expect(result.current).toMatchObject({ isLocked: false, isPrompting: false });
  });

  it("stays locked on a cancel, without prompting on the return to active the sheet brings", async () => {
    vi.useFakeTimers();
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    await act(async () => {
      prompts.cancel();
    });
    act(() => {
      moveAppTo("active");
    });

    expect(result.current).toMatchObject({ isLocked: true, isPrompting: false });
    expect(prompts.count()).toBe(1);
  });

  it("prompts again on unlock() only once the cancelled prompt has settled for 300 ms", async () => {
    vi.useFakeTimers();
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));
    await act(async () => {
      prompts.cancel();
    });

    act(() => {
      vi.advanceTimersByTime(299);
      result.current.unlock();
    });
    expect(prompts.count()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1);
      result.current.unlock();
    });

    expect(result.current.isPrompting).toBe(true);
    expect(prompts.count()).toBe(2);
  });

  it.each(["inactive", "background"] as const)("locks on %s while the switch reads on", (state) => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { stored, isEnabled } = lockSwitch(false);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    stored.isOn = true;
    act(() => {
      moveAppTo(state);
    });

    expect(result.current.isLocked).toBe(true);
    expect(prompts.count()).toBe(0);
  });

  it.each(["inactive", "background"] as const)(
    "stays open on %s once the switch reads off",
    async (state) => {
      vi.useFakeTimers();
      const { device, useBiometricLock } = appBiometrics();
      const prompts = holdPrompts(device);
      const { stored, isEnabled } = lockSwitch(true);
      const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));
      await act(async () => {
        prompts.succeed();
      });

      stored.isOn = false;
      act(() => {
        vi.advanceTimersByTime(300);
        moveAppTo(state);
      });

      expect(result.current.isLocked).toBe(false);
    },
  );

  it("prompts on a return to active while locked, and not while open", async () => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { stored, isEnabled } = lockSwitch(false);
    renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    act(() => {
      moveAppTo("active");
    });
    expect(prompts.count()).toBe(0);

    stored.isOn = true;
    act(() => {
      moveAppTo("background");
    });
    act(() => {
      moveAppTo("active");
    });
    expect(prompts.count()).toBe(1);
  });

  it("stops listening once unmounted", () => {
    const { useBiometricLock } = appBiometrics();
    const { isEnabled } = lockSwitch(false);
    const { unmount } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));
    expect(appStateListenerCount()).toBe(1);

    unmount();

    expect(appStateListenerCount()).toBe(0);
  });

  it("does not re-lock under its own prompt, which moves the app to inactive", async () => {
    vi.useFakeTimers();
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    act(() => {
      moveAppTo("inactive");
    });
    await act(async () => {
      prompts.succeed();
    });
    act(() => {
      moveAppTo("active");
      moveAppTo("inactive");
    });

    expect(result.current.isLocked).toBe(false);
    expect(prompts.count()).toBe(1);
  });

  it("locks again on inactive once the prompt has settled for 300 ms", async () => {
    vi.useFakeTimers();
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));
    await act(async () => {
      prompts.succeed();
    });

    act(() => {
      vi.advanceTimersByTime(299);
      moveAppTo("inactive");
    });
    expect(result.current.isLocked).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
      moveAppTo("inactive");
    });
    expect(result.current.isLocked).toBe(true);
  });

  it("asks once while a prompt is open, however often unlock() is called", () => {
    const { device, useBiometricLock } = appBiometrics();
    const prompts = holdPrompts(device);
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    act(() => {
      result.current.unlock();
      result.current.unlock();
      moveAppTo("active");
    });

    expect(prompts.count()).toBe(1);
  });

  it("can prompt again after an onError that throws, which stays an unhandled rejection", async () => {
    let unhandledCount = 0;
    const record = () => {
      unhandledCount += 1;
    };
    process.on("unhandledRejection", record);
    const { device, useBiometricLock } = appBiometrics({
      onError: () => {
        throw new Error("the reporter failed");
      },
    });
    device.authenticateAsync = () => Promise.reject(new Error("UnavailabilityError"));
    const { isEnabled } = lockSwitch(true);
    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));
    // Real timers: Node reports a rejection nothing handled after a macrotask, and the prompt
    // settles 300 ms after it closed.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
    });
    process.off("unhandledRejection", record);
    expect(unhandledCount).toBe(1);
    expect(result.current.isPrompting).toBe(false);

    const prompts = holdPrompts(device);
    act(() => {
      result.current.unlock();
    });

    expect(prompts.count()).toBe(1);
  });

  it("hands a prompt the SDK throws on to onError, and stays locked", async () => {
    const onError = vi.fn();
    const { device, useBiometricLock } = appBiometrics({ onError });
    const cause = new Error("UnavailabilityError");
    device.authenticateAsync = () => Promise.reject(cause);
    const { isEnabled } = lockSwitch(true);

    const { result } = renderHook(() => useBiometricLock({ promptMessage, isEnabled }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalledExactlyOnceWith(cause, { operation: "authenticate" });
    });
    expect(result.current).toMatchObject({ isLocked: true, isPrompting: false });
  });
});
