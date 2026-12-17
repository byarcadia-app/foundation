import type { UiHref, UiRouter } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

/**
 * Back, or home when nothing is under this screen: a deep link opens it alone in the stack, where
 * `back()` does nothing and a back button would be dead.
 */
export function goBackOrHome(router: UiRouter, homeHref: UiHref = "/"): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(homeHref);
}

/** `goBackOrHome` on the router `UiProvider` holds; it throws outside the provider. */
export function useGoBackOrHome(homeHref: UiHref = "/"): () => void {
  const { router } = useUi("useGoBackOrHome");

  return () => {
    goBackOrHome(router, homeHref);
  };
}
