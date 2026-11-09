import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";

import type { UiHref } from "./ui-modules.ts";
import { useUi } from "./ui-provider.tsx";

export type FirstRunGateProps = {
  /** The app's read of its first-run flag, such as onboarding done. Synchronous, read once. */
  isComplete: () => boolean;
  /** Where a first launch goes, such as the first onboarding step. */
  firstRunHref: UiHref;
  /** Where every later launch goes, such as the tabs. */
  homeHref: UiHref;
};

/**
 * The first-run gate: render it as the index route, not as a wrapper in the root layout, which
 * would hold the splash screen. It replaces before the first paint, and reads the flag once, so a
 * flag that flips while the person onboards cannot race the replace.
 */
export function FirstRunGate({ isComplete, firstRunHref, homeHref }: FirstRunGateProps): ReactNode {
  const { router } = useUi("FirstRunGate");

  const [target] = useState(() => (isComplete() ? homeHref : firstRunHref));

  useLayoutEffect(() => {
    router.replace(target);
  }, [router, target]);

  return null;
}

/** What expo-router hands `redirectSystemPath`; `path` is often a whole URL, never parsed here. */
export type SystemPathEvent = { path: string; initial: boolean };

export type RedirectSystemPathConfig = {
  /** The app's read of its first-run flag. Called for each link, never subscribed. */
  isComplete: () => boolean;
  /** The route that renders `FirstRunGate`; a cold link before the first run goes here. */
  gateHref?: string;
};

/**
 * The guard for `+native-intent.tsx`: every URL from outside the app passes it, a plain launch too.
 * Before the first run a cold link goes to the gate, and a warm one is dropped, since the gate
 * would stack the first run over the screen on show.
 */
export function createRedirectSystemPath({
  isComplete,
  gateHref = "/",
}: RedirectSystemPathConfig): (event: SystemPathEvent) => string | null {
  return ({ path, initial }) => {
    if (isComplete()) {
      return path;
    }
    return initial ? gateHref : null;
  };
}
