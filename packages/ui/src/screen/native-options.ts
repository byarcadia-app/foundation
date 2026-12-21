import { useMemo } from "react";

import { useLiquidGlass } from "#src/buttons/use-liquid-glass.ts";
import { usePaletteColor } from "#src/palette/use-palette-color.ts";

/** The part of a native header's options that colours its title, back button and tint. */
export type BarOptions = {
  headerBackButtonDisplayMode: "minimal";
  headerTintColor: string | undefined;
  headerTitleStyle: { color: string | undefined };
  headerLargeTitleStyle: { color: string | undefined };
};

/** The part of a native header's options that colours its search field. */
export type SearchBarOptions = {
  headerSearchBarOptions: {
    tintColor: string | undefined;
    textColor: string | undefined;
    hintTextColor: string | undefined;
  };
};

/** What a native bar draws behind its title: nothing, a blur, or the system's glass. */
export type BarMaterial = {
  headerTransparent: boolean;
  headerBlurEffect: "systemChromeMaterial" | undefined;
};

/** The options of a form sheet: as tall as its content, with a grabber and the theme's overlay. */
export type FormSheetOptions = {
  presentation: "formSheet";
  sheetAllowedDetents: "fitToContents";
  sheetGrabberVisible: true;
  sheetCornerRadius: number | undefined;
  contentStyle: { backgroundColor: string | undefined };
};

/** The title, back button and tint of a native header, in the theme's foreground. */
export function useBarOptions(): BarOptions {
  const color = usePaletteColor("--color-foreground");
  return useMemo(
    () => ({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: color,
      headerTitleStyle: { color },
      headerLargeTitleStyle: { color },
    }),
    [color],
  );
}

/** The tint, text and hint colours of a header's search field, from the theme. */
export function useSearchBarOptions(): SearchBarOptions {
  const tintColor = usePaletteColor("--color-accent");
  const textColor = usePaletteColor("--color-foreground");
  const hintTextColor = usePaletteColor("--color-muted");
  return useMemo(
    () => ({ headerSearchBarOptions: { tintColor, textColor, hintTextColor } }),
    [tintColor, textColor, hintTextColor],
  );
}

/**
 * The bar's material for a screen whose content scrolls under it (`isCovering`) or does not.
 * Under Liquid Glass the system draws the bar over the content and a blur would double it; below
 * iOS 26, or under Reduce Transparency, the covering bar takes a system blur.
 */
export function useBarMaterial(isCovering: boolean): BarMaterial {
  const isGlass = useLiquidGlass();
  return barMaterial(isCovering, isGlass);
}

/** `useBarMaterial` for a caller that already knows whether Liquid Glass renders. */
export function barMaterial(isCovering: boolean, isGlass: boolean): BarMaterial {
  return {
    headerTransparent: isCovering,
    headerBlurEffect: isCovering && !isGlass ? "systemChromeMaterial" : undefined,
  };
}

/**
 * The `options` of a form sheet screen. The corner radius stays the app's; the title and the
 * toolbar are its own options.
 */
export function useFormSheetOptions({
  cornerRadius,
}: { cornerRadius?: number } = {}): FormSheetOptions {
  const backgroundColor = usePaletteColor("--color-overlay");
  return useMemo(
    () => ({
      presentation: "formSheet",
      sheetAllowedDetents: "fitToContents",
      sheetGrabberVisible: true,
      sheetCornerRadius: cornerRadius,
      contentStyle: { backgroundColor },
    }),
    [cornerRadius, backgroundColor],
  );
}
