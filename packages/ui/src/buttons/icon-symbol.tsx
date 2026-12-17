import { useThemeColor } from "heroui-native";
import type { ThemeColor } from "heroui-native";
import type { ReactNode } from "react";

import type { SymbolWeight } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

export type IconSymbolProps = {
  /** An SF Symbol name, such as `chevron.left`. */
  name: string;
  /** The point size; the symbol scales to it natively, with no layout box around it. */
  size?: number;
  weight?: SymbolWeight;
  /** A HeroUI theme colour, never a raw one: the tint follows the theme and its colour scheme. */
  color?: ThemeColor;
};

/**
 * An SF Symbol from the app's expo-symbols, tinted with a theme colour. `tintColor` is a native prop
 * no class reaches, so it takes the value `useThemeColor` reads.
 */
export function IconSymbol({
  name,
  size = 24,
  weight = "regular",
  color = "foreground",
}: IconSymbolProps): ReactNode {
  const { SymbolView } = useUi("IconSymbol");
  const tintColor = useThemeColor(color);

  return <SymbolView name={name} size={size} weight={weight} tintColor={tintColor} />;
}
