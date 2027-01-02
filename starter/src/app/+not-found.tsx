import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";

/**
 * An unknown link ends on the first screen, not on the router's own page: it pops back to it, or
 * takes this one's place where the link opened the app. The pop closes an unread Onboarding too:
 * an app with one adds the guard of the `byarcadia-app-stack-rules` skill.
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
