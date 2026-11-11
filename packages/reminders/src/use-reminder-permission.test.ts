import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { createAppReminders } from "#test/app-reminders.ts";
import { createFakeNotifications, DENIED, GRANTED, UNDECIDED } from "#test/fake-notifications.ts";
import { appStateListenerCount, moveAppTo } from "#test/react-native.ts";

describe("useReminderPermission", () => {
  it("is null until the first read, then what iOS reports", async () => {
    const { useReminderPermission } = createAppReminders({
      notifications: createFakeNotifications(UNDECIDED),
    });

    const { result } = renderHook(() => useReminderPermission());

    expect(result.current.permission).toBeNull();
    await waitFor(() => {
      expect(result.current.permission).toEqual({ granted: false, canAskAgain: true });
    });
  });

  it("reads again on a return to the foreground, as from a grant in Settings", async () => {
    const notifications = createFakeNotifications(DENIED);
    const { useReminderPermission } = createAppReminders({ notifications });
    const { result } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(DENIED);
    });

    notifications.permission = GRANTED;
    act(() => {
      moveAppTo("background");
    });
    expect(result.current.permission).toEqual(DENIED);
    act(() => {
      moveAppTo("active");
    });

    await waitFor(() => {
      expect(result.current.permission).toEqual(GRANTED);
    });
  });

  it("keeps an unchanged answer's identity across reads", async () => {
    const { useReminderPermission } = createAppReminders({
      notifications: createFakeNotifications(GRANTED),
    });
    const { result } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(GRANTED);
    });
    const first = result.current.permission;

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.permission).toBe(first);
  });

  it("refreshes on demand and returns what it read", async () => {
    const notifications = createFakeNotifications(UNDECIDED);
    const { useReminderPermission } = createAppReminders({ notifications });
    const { result } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(UNDECIDED);
    });

    notifications.permission = GRANTED;
    let read: unknown;
    await act(async () => {
      read = await result.current.refresh();
    });

    expect(read).toEqual(GRANTED);
    expect(result.current.permission).toEqual(GRANTED);
  });

  it("stops listening once it unmounts", async () => {
    const { useReminderPermission } = createAppReminders();
    const { result, unmount } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(GRANTED);
    });
    expect(appStateListenerCount()).toBe(1);

    unmount();

    expect(appStateListenerCount()).toBe(0);
  });

  it("reports a read that fails on mount to onError, with nothing unhandled", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const failure = new Error("native module failed");
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(failure);
    const onError = vi.fn();
    const { useReminderPermission } = createAppReminders({ notifications, onError });

    const { result } = renderHook(() => useReminderPermission());

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(failure, { operation: "readPermission" });
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.permission).toBeNull();
  });

  it("reports a read that fails on a return to the foreground", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const onError = vi.fn();
    const { useReminderPermission } = createAppReminders({ notifications, onError });
    const { result } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(GRANTED);
    });
    const failure = new Error("native module failed");
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(failure);

    act(() => {
      moveAppTo("active");
    });

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(failure, { operation: "readPermission" });
    });
    expect(result.current.permission).toEqual(GRANTED);
  });

  it("rejects a refresh to the app that awaits it, and not to onError", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const onError = vi.fn();
    const { useReminderPermission } = createAppReminders({ notifications, onError });
    const { result } = renderHook(() => useReminderPermission());
    await waitFor(() => {
      expect(result.current.permission).toEqual(GRANTED);
    });
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(new Error("native"));

    await expect(result.current.refresh()).rejects.toThrow("native");
    expect(onError).not.toHaveBeenCalled();
  });

  it("drops a failed read, and throws nothing on a later task, when the app passes no onError", async () => {
    const notifications = createFakeNotifications(GRANTED);
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(
      new Error("native module failed"),
    );
    const { useReminderPermission } = createAppReminders({ notifications });
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    const { result } = renderHook(() => useReminderPermission());
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(result.current.permission).toBeNull();
    vi.useRealTimers();
  });

  it("rethrows on a later task when onError itself throws", async () => {
    const notifications = createFakeNotifications(GRANTED);
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(
      new Error("native module failed"),
    );
    const reporterFailure = new Error("reporter failed");
    const { useReminderPermission } = createAppReminders({
      notifications,
      onError: () => {
        throw reporterFailure;
      },
    });
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    renderHook(() => useReminderPermission());
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).toThrow(reporterFailure);
    vi.useRealTimers();
  });
});
