import { focusManager } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";
import type { AppStateStatus } from "react-native";

function onAppStateChange(status: AppStateStatus): void {
  focusManager.setFocused(status === "active");
}

/**
 * Tells TanStack Query when the app comes back to the foreground, which React Native never reports
 * to it on its own, so a query that went stale in the background refetches. Mount it once.
 */
export function useAppStateFocus(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", onAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);
}
