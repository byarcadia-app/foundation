import { createElement, useSyncExternalStore } from "react";
import type { ComponentType, ReactElement } from "react";
import type { ViewStyle } from "react-native";
import type { ThemeName, Uniwind as RealUniwind, useUniwind as realUseUniwind } from "uniwind";

import type { GlassViewProps } from "#src/index.ts";

let currentTheme: ThemeName = "light";
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The theme Uniwind paints from now on, as `Uniwind.setTheme` or the system would set it. */
export function paintTheme(theme: ThemeName): void {
  currentTheme = theme;
  for (const listener of listeners) {
    listener();
  }
}

export const Uniwind = {
  setTheme(theme: string): void {
    paintTheme(theme === "system" ? "light" : theme);
  },
} satisfies Pick<typeof RealUniwind, "setTheme">;

export const useUniwind: typeof realUseUniwind = () => ({
  theme: useSyncExternalStore(subscribe, () => currentTheme),
  hasAdaptiveThemes: false,
});

/** The styles Uniwind resolves for the classes the Package puts on a glass view; others resolve to none. */
const CLASS_STYLES: Record<string, ViewStyle> = {
  "absolute inset-0": { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
};

type StyledGlassViewProps = GlassViewProps & { className?: string };

/**
 * `withUniwind` over a glass view, as Uniwind 1.13 runs it. Auto mode claims `glassEffectStyle` as a
 * style slot, so the native view gets an array and builds no glass: here it gets none.
 */
export function withUniwind(
  Component: ComponentType<GlassViewProps>,
  options?: { style: { fromClassName: "className" } },
): (props: StyledGlassViewProps) => ReactElement {
  return ({ className, ...props }) => {
    const style =
      className === undefined ? props.style : [CLASS_STYLES[className] ?? {}, props.style];
    if (options === undefined) {
      return createElement(Component, { ...props, style, glassEffectStyle: undefined });
    }
    return createElement(Component, { ...props, style });
  };
}
