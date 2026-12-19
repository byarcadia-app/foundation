import { focusManager, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { useAppStateFocus } from "#src/index.ts";
import { appStateListenerCount, moveAppTo } from "#test/react-native.ts";
import { renderWithClient } from "#test/render-with-client.tsx";

describe("useAppStateFocus", () => {
  it("leaves TanStack Query unfocused when the app moves to the background", () => {
    renderHook(() => {
      useAppStateFocus();
    });

    act(() => {
      moveAppTo("background");
    });

    expect(focusManager.isFocused()).toBe(false);
  });

  it("leaves TanStack Query focused when the app returns to the foreground", () => {
    renderHook(() => {
      useAppStateFocus();
    });
    act(() => {
      moveAppTo("background");
    });

    act(() => {
      moveAppTo("active");
    });

    expect(focusManager.isFocused()).toBe(true);
  });

  it("refetches a read that went stale in the background once the app returns", async () => {
    let rows = ["Milk"];
    const { result } = renderWithClient(() => {
      useAppStateFocus();
      return useQuery({ queryKey: ["items"], queryFn: () => rows });
    });
    await waitFor(() => {
      expect(result.current.data).toEqual(["Milk"]);
    });
    act(() => {
      moveAppTo("background");
    });
    // Written while no screen was looking, as a notification action does.
    rows = ["Milk", "Bread"];

    act(() => {
      moveAppTo("active");
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(["Milk", "Bread"]);
    });
  });

  it("stops listening to AppState once unmounted", () => {
    const { unmount } = renderHook(() => {
      useAppStateFocus();
    });
    expect(appStateListenerCount()).toBe(1);

    unmount();

    expect(appStateListenerCount()).toBe(0);
  });
});
