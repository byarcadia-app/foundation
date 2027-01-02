import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";

/**
 * An unknown link ends on the first screen, not on the router's own page. The pop back to that screen
 * closes an unread onboarding over it too: an app with one adds the guard the
 * `byarcadia-app-stack-rules` skill names.
 */
export default function NotFoundRoute() {
  const router = useRouter();
  useFocusEffect(
    useCallback(() => {
      router.dismissTo("/");
    }, [router]),
  );

  return null;
}
