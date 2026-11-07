// The fallback where glass cannot render is HeroUI's `Button`; `IconButton` plays its own haptic.
// oxlint-disable-next-line anti-slop/no-heroui-button-outside-button
import { Button, cn, useThemeColor } from "heroui-native";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useUniwind } from "uniwind";

import { IconSymbol } from "./icon-symbol.tsx";
import type { GlassEffectStyle, SymbolWeight } from "./ui-modules.ts";
import { useUi } from "./ui-provider.tsx";
import { useLiquidGlassView } from "./use-liquid-glass.ts";

/** `icon` for close or back chrome, `fab` for a floating action button. */
export type IconButtonSize = "icon" | "fab";

/**
 * `accent` tints the glass and fills the fallback with the accent colour. `plain` is a bare glyph
 * with no glass, legible only on the background, never over content.
 */
export type IconButtonVariant = "default" | "accent" | "plain";

/**
 * Apple's hit targets: 44 pt for a chrome icon, 56 pt for a FAB. The glass takes the diameter as a
 * number through `style`; the fallback takes the class.
 */
const SIZES: Record<
  IconButtonSize,
  { diameter: number; className: string; iconSize: number; haptic: "light" | "medium" }
> = {
  icon: { diameter: 44, className: "size-11", iconSize: 18, haptic: "light" },
  fab: { diameter: 56, className: "size-14", iconSize: 24, haptic: "medium" },
};

/**
 * `ghost` is the one transparent variant HeroUI ships: its `button.css` is unlayered, so a
 * `bg-transparent` class would lose to `tertiary` in silence.
 */
const BUTTON_VARIANT: Record<IconButtonVariant, "tertiary" | "primary" | "ghost"> = {
  default: "tertiary",
  accent: "primary",
  plain: "ghost",
};

/** The colour scheme Uniwind paints, which the glass takes: `auto` would follow iOS instead. */
function usePaintedScheme(): "light" | "dark" {
  const { theme } = useUniwind();
  return theme === "dark" ? "dark" : "light";
}

export type GlassChromeDiscProps = {
  size?: IconButtonSize;
};

/**
 * The glass disc alone, behind chrome that must own its outer node, such as a menu trigger that
 * measures its child. Where glass cannot render, it draws the surface behind a hairline.
 */
export function GlassChromeDisc({ size = "icon" }: GlassChromeDiscProps): ReactNode {
  const glass = useLiquidGlassView("GlassChromeDisc");
  const borderColor = useThemeColor("border");
  const colorScheme = usePaintedScheme();

  if (!glass.renders) {
    return (
      <View
        className="absolute inset-0 rounded-full border border-border bg-surface"
        pointerEvents="none"
      />
    );
  }

  return (
    <glass.View
      className="absolute inset-0"
      style={{ borderRadius: SIZES[size].diameter / 2, borderWidth: 1, borderColor }}
      glassEffectStyle="regular"
      colorScheme={colorScheme}
      pointerEvents="none"
    />
  );
}

export type IconButtonProps = {
  /** An SF Symbol name: the icon is the button's whole content. */
  icon: string;
  iconWeight?: SymbolWeight;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  /** Overrides the default, `regular`; `clear` suits a FAB over rich content. */
  glassEffectStyle?: GlassEffectStyle;
  /** `false` forces the fallback where glass renders, to compare the two paths. */
  useGlass?: boolean;
  /** `false` plays no haptic on a press. */
  withHaptics?: boolean;
  isDisabled?: boolean;
  /** Required: nothing else describes an icon-only button. */
  accessibilityLabel: string;
  onPress?: () => void;
  className?: string;
  testID?: string;
};

/**
 * An icon-only button on iOS 26 Liquid Glass. Below iOS 26 `GlassView` renders a transparent view,
 * so where glass cannot render the button is HeroUI's `Button`.
 */
export function IconButton({
  icon,
  iconWeight = "regular",
  size = "icon",
  variant = "default",
  glassEffectStyle = "regular",
  useGlass = true,
  withHaptics = true,
  isDisabled = false,
  accessibilityLabel,
  onPress,
  className,
  testID,
}: IconButtonProps): ReactNode {
  const { haptics } = useUi("IconButton");
  const glass = useLiquidGlassView("IconButton");
  const accentColor = useThemeColor("accent");
  const borderColor = useThemeColor("border");
  const colorScheme = usePaintedScheme();

  const { diameter, className: sizeClassName, iconSize, haptic } = SIZES[size];
  // Without a hairline an untinted disc over a flat background shows no edge.
  const hasHairline = variant === "default";

  const handlePress = () => {
    if (isDisabled) {
      return;
    }
    if (withHaptics) {
      haptics[haptic]();
    }
    onPress?.();
  };

  const symbol = (
    <IconSymbol
      name={icon}
      size={iconSize}
      weight={iconWeight}
      color={variant === "accent" ? "accent-foreground" : "foreground"}
    />
  );

  if (glass.renders && useGlass && variant !== "plain") {
    return (
      <glass.View
        className={className}
        style={{
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          borderWidth: hasHairline ? 1 : 0,
          borderColor,
        }}
        glassEffectStyle={glassEffectStyle}
        colorScheme={colorScheme}
        // The glass gives the native press feedback, so this path skips HeroUI's scale animation.
        isInteractive={!isDisabled}
        tintColor={variant === "accent" ? accentColor : undefined}>
        <Pressable
          className="flex-1 items-center justify-center"
          disabled={isDisabled}
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ disabled: isDisabled }}
          testID={testID}>
          {symbol}
        </Pressable>
      </glass.View>
    );
  }

  return (
    <Button
      isIconOnly
      variant={BUTTON_VARIANT[variant]}
      className={cn(
        sizeClassName,
        "rounded-full",
        hasHairline && "border border-border",
        className,
      )}
      isDisabled={isDisabled}
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      testID={testID}>
      {symbol}
    </Button>
  );
}
