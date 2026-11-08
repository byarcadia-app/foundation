import { createContext, useContext, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { withUniwind } from "uniwind";

import type { Haptics } from "./haptics/create-haptics.ts";
import type { GlassEffectModule, GlassViewProps, SymbolsModule, UiRouter } from "./ui-modules.ts";

export type UiProviderProps = {
  /** The app's haptics, from `createHaptics`: every button plays behind the app's own switch. */
  haptics: Haptics;
  /** The app's module: `import * as GlassEffect from "expo-glass-effect"`. */
  glassEffect: GlassEffectModule;
  /** The app's module: `import * as Symbols from "expo-symbols"`. */
  symbols: SymbolsModule;
  /** The app's expo-router `router`. */
  router: UiRouter;
  children?: ReactNode;
};

/** The app's `GlassView` with a `className` that Uniwind maps onto `style` alone. */
export type StyledGlassView = (props: GlassViewProps & { className?: string }) => ReactNode;

type ResolvedGlass = {
  /** Both of expo-glass-effect's gates, read once: neither changes while the app runs. */
  isReady: boolean;
  View: StyledGlassView;
};

type UiContextValue = {
  haptics: Haptics;
  router: UiRouter;
  glass: ResolvedGlass;
  SymbolView: SymbolsModule["SymbolView"];
};

const UiContext = createContext<UiContextValue | null>(null);

function resolveGlass(glassEffect: GlassEffectModule): ResolvedGlass {
  return {
    // The API gate guards iOS 26 betas that ship without it and crash on render (expo/expo#40911).
    isReady: glassEffect.isGlassEffectAPIAvailable() && glassEffect.isLiquidGlassAvailable(),
    // Auto mode turns `glassEffectStyle` into a style array, and no glass is ever built.
    View: withUniwind(glassEffect.GlassView, { style: { fromClassName: "className" } }),
  };
}

/** Hands the app's haptics, modules and router to every component of the Package. */
export function UiProvider({
  haptics,
  glassEffect,
  symbols,
  router,
  children,
}: UiProviderProps): ReactElement {
  const [glass] = useState(() => resolveGlass(glassEffect));

  const value = useMemo(
    () => ({ haptics, router, glass, SymbolView: symbols.SymbolView }),
    [haptics, router, glass, symbols.SymbolView],
  );

  return <UiContext value={value}>{children}</UiContext>;
}

/** What `UiProvider` holds, for the component or hook named; it throws outside the provider. */
export function useUi(component: string): UiContextValue {
  const value = useContext(UiContext);
  if (value === null) {
    throw new Error(
      `${component} is used outside UiProvider. Render UiProvider once, inside HeroUINativeProvider in the root layout.`,
    );
  }
  return value;
}
