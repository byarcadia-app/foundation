import { createElement, useSyncExternalStore } from "react";
import type { ComponentType, ReactElement } from "react";
import type { ViewStyle } from "react-native";
import type { ThemeName, Uniwind as RealUniwind, useUniwind as realUseUniwind } from "uniwind";

import type { ColorScheme, GlassViewProps } from "#src/index.ts";

import { resetAfterEachTest } from "./stand-in-reset.ts";

export type SystemScheme = "light" | "dark";

let systemScheme: SystemScheme = "light";
// React Native's own state: the scheme the app forces, and the scheme it last reported to JS.
let override: SystemScheme | null = null;
let reportedScheme: SystemScheme = systemScheme;
let currentTheme: ThemeName = systemScheme;
let hasAdaptiveThemes = true;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const paint = (theme: ThemeName, isAdaptive: boolean) => {
  if (theme === currentTheme && isAdaptive === hasAdaptiveThemes) {
    return;
  }
  currentTheme = theme;
  hasAdaptiveThemes = isAdaptive;
  for (const listener of listeners) {
    listener();
  }
};

// React Native's `appearanceChanged`, which Uniwind follows only while no theme is chosen.
const reportAppearance = (scheme: SystemScheme) => {
  reportedScheme = scheme;
  if (hasAdaptiveThemes) {
    paint(scheme, true);
  }
};

/** The theme Uniwind paints from now on, as a chosen theme would set it. */
export function paintTheme(theme: ThemeName): void {
  paint(theme, false);
}

/** `Uniwind.setTheme` as Uniwind 1.13 runs it on a device, for the schemes the Package passes. */
export const Uniwind = {
  setTheme(theme: ColorScheme): void {
    if (theme === "system") {
      // Uniwind reads React Native's last report before it clears the override that report holds.
      paint(reportedScheme, true);
      override = null;
      return;
    }
    override = theme;
    reportedScheme = theme;
    paint(theme, false);
  },
} satisfies Pick<typeof RealUniwind, "setTheme">;

type Variables = Record<string, string | number>;

let variables: Record<SystemScheme, Variables> = { light: {}, dark: {} };

/** The values the app's theme sets for its CSS variables, in light and in dark. */
export function setCSSVariables(next: Record<SystemScheme, Variables>): void {
  variables = next;
}

const variableIn = (theme: ThemeName, name: string): string | number | undefined =>
  theme === "dark" ? variables.dark[name] : variables.light[name];

/** `useCSSVariable` as Uniwind runs it: the value in the theme it paints, which it follows. */
export function useCSSVariable(name: string): string | number | undefined;
export function useCSSVariable(names: string[]): (string | number | undefined)[];
export function useCSSVariable(
  names: string | string[],
): string | number | undefined | (string | number | undefined)[] {
  const theme = useSyncExternalStore(subscribe, () => currentTheme);
  return Array.isArray(names)
    ? names.map((name) => variableIn(theme, name))
    : variableIn(theme, names);
}

/** `useResolveClassNames` for the one class the Package reads: the last `bg-*`, in the painted theme. */
export function useResolveClassNames(className: string): ViewStyle {
  const theme = useSyncExternalStore(subscribe, () => currentTheme);
  const token = className
    .split(" ")
    .filter((name) => name.startsWith("bg-"))
    .at(-1);
  const color = token === undefined ? undefined : variableIn(theme, `--color-${token.slice(3)}`);
  return color === undefined ? {} : { backgroundColor: String(color) };
}

export const useUniwind: typeof realUseUniwind = () => ({
  theme: useSyncExternalStore(subscribe, () => currentTheme),
  hasAdaptiveThemes: useSyncExternalStore(subscribe, () => hasAdaptiveThemes),
});

/** Uniwind as the app launches: no theme set yet, so it follows the system, which shows `scheme`. */
export function launchUniwind(scheme: SystemScheme): void {
  systemScheme = scheme;
  override = null;
  reportedScheme = scheme;
  currentTheme = scheme;
  hasAdaptiveThemes = true;
  variables = { light: {}, dark: {} };
  listeners.clear();
}

resetAfterEachTest(() => {
  launchUniwind("light");
});

/** The person switches the system appearance; React Native reports it unless the app forces one. */
export function setSystemScheme(scheme: SystemScheme): void {
  systemScheme = scheme;
  if (override === null) {
    reportAppearance(scheme);
  }
}

/** React Native's report once a cleared override lets the system's scheme show again. */
export function reportSystemScheme(): void {
  if (override === null) {
    reportAppearance(systemScheme);
  }
}

/** The styles Uniwind resolves for the classes the Package puts on a glass view; others resolve to none. */
const CLASS_STYLES: Record<string, ViewStyle> = {
  "absolute inset-0": { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
};

type StyledGlassViewProps = GlassViewProps & { className?: string };

/**
 * `withUniwind` as Uniwind 1.13 runs it. Auto mode claims `glassEffectStyle` as a style slot, so a
 * glass view gets an array and builds no glass: here it gets none. Auto mode hands every other
 * `*ClassName` on as it is, for the stand-in beneath to draw.
 */
export function withUniwind<P extends object>(
  Component: ComponentType<P>,
): (props: P & Record<`${string}ClassName`, string | undefined>) => ReactElement;
export function withUniwind(
  Component: ComponentType<GlassViewProps>,
  options: { style: { fromClassName: "className" } },
): (props: StyledGlassViewProps) => ReactElement;
export function withUniwind(
  Component: ComponentType<StyledGlassViewProps>,
  options?: { style: { fromClassName: "className" } },
): (props: StyledGlassViewProps) => ReactElement {
  if (options === undefined) {
    return ({ glassEffectStyle: _claimed, ...props }) => createElement(Component, props);
  }
  return ({ className, ...props }) => {
    const style =
      className === undefined ? props.style : [CLASS_STYLES[className] ?? {}, props.style];
    return createElement(Component, { ...props, style });
  };
}
