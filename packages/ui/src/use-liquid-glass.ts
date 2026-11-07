import { useReduceTransparency } from "@byarcadia-app/accessibility";
import type { ReactNode } from "react";

import type { GlassViewProps } from "./ui-modules.ts";
import { useUi } from "./ui-provider.tsx";

type Glass = {
  /** Whether Liquid Glass renders now. */
  renders: boolean;
  /** The app's `GlassView`, with a `className` Uniwind maps onto `style`. */
  View: (props: GlassViewProps & { className?: string }) => ReactNode;
};

/**
 * The glass, for the component named. It renders while both of expo-glass-effect's gates hold and
 * Reduce Transparency is off: the gates never change while the app runs, Reduce Transparency does.
 */
export function useLiquidGlassView(component: string): Glass {
  const { glass } = useUi(component);
  const isReduceTransparency = useReduceTransparency();
  return { renders: glass.isReady && !isReduceTransparency, View: glass.View };
}

/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export function useLiquidGlass(): boolean {
  return useLiquidGlassView("useLiquidGlass").renders;
}
