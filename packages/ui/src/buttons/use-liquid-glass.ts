import { useReduceTransparency } from "#src/accessibility/use-reduce-transparency.ts";
import { useUi } from "#src/provider/ui-provider.tsx";
import type { StyledGlassView } from "#src/provider/ui-provider.tsx";

type LiquidGlass = {
  /** Whether Liquid Glass renders now. */
  renders: boolean;
  View: StyledGlassView;
};

/**
 * The glass, for the component named. It renders while both of expo-glass-effect's gates hold and
 * Reduce Transparency is off: the gates never change while the app runs, Reduce Transparency does.
 */
export function useLiquidGlassView(component: string): LiquidGlass {
  const { glass } = useUi(component);
  const isReduceTransparency = useReduceTransparency();
  return { renders: glass.isReady && !isReduceTransparency, View: glass.View };
}

/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export function useLiquidGlass(): boolean {
  return useLiquidGlassView("useLiquidGlass").renders;
}
