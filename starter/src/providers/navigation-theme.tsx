import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import type { ReactNode } from "react";

import { useColorScheme } from "@/infra/color-scheme";

/**
 * The navigators' theme in the painted scheme. expo-router takes a native header's interface style
 * and ground from it, and stays light without one, whatever colours the screen options set.
 */
export function NavigationTheme({ children }: { children: ReactNode }) {
  const { isDark } = useColorScheme();

  return <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>{children}</ThemeProvider>;
}

/**
 * The status bar of each screen, against the painted scheme. Without it a scheme chosen in the app
 * can leave the bar black on the dark ground of a pushed screen.
 */
export function useStatusBarOptions(): { statusBarStyle: "light" | "dark" } {
  const { isDark } = useColorScheme();

  return { statusBarStyle: isDark ? "light" : "dark" };
}
