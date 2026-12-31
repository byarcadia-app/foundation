import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";

/**
 * An unknown link ends on the first screen, in place of the router's own page. It pops back to that
 * screen where the app has it, and takes this one's place where the link opened the app.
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
