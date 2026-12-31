import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { UiHref } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { isReadableLink } from "./readable-link.ts";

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
 * would hold the splash screen. It reads the flag once and queues its replace in a layout effect;
 * expo-router runs its queue in an effect, so the replace lands after the first commit.
 */
export function FirstRunGate({ isComplete, firstRunHref, homeHref }: FirstRunGateProps): ReactNode {
  const { router } = useUi("FirstRunGate");

  const [target] = useState(() => (isComplete() ? homeHref : firstRunHref));

  // Replaces once per mount: StrictMode runs the effect twice, and a second replace would stack.
  const replaced = useRef(false);

  useLayoutEffect(() => {
    if (replaced.current) {
      return;
    }
    replaced.current = true;
    router.replace(target);
  }, [router, target]);

  return null;
}

/** What expo-router hands `redirectSystemPath`; `path` is often a whole URL. */
export type SystemPathEvent = { path: string; initial: boolean };

export type RedirectSystemPathConfig = {
  /** The app's read of its first-run flag. Called for each link, never subscribed. */
  isComplete: () => boolean;
  /**
   * The route that renders `FirstRunGate`; a cold link before the first run goes here, and one the
   * router cannot read.
   */
  gateHref?: string;
};

/**
 * The guard for `+native-intent.tsx`, which every URL from outside the app passes. Before the first
 * run, and for a link the router would throw on, a cold link goes to the gate and a warm one is
 * dropped, since the gate would stack the first run over the screen on show.
 */
export function createRedirectSystemPath({
  isComplete,
  gateHref = "/",
}: RedirectSystemPathConfig): (event: SystemPathEvent) => string | null {
  return ({ path, initial }) => {
    if (isComplete() && isReadableLink({ path, initial })) {
      return path;
    }
    return initial ? gateHref : null;
  };
}
