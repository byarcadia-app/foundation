import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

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
});
