// The fallback where glass cannot render is HeroUI's `Button`, pressing at the provider's
// `pressFeedback`; each button here plays its own haptic.
import { Button, cn, useThemeColor } from "heroui-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import type { SymbolWeight } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";
import { usePaintedScheme } from "#src/provider/use-painted-scheme.ts";

import { IconSymbol } from "./icon-symbol.tsx";
import { appPressProps } from "./press-feedback.ts";
import { useLiquidGlassView } from "./use-liquid-glass.ts";
import { usePressDim } from "./use-press-dim.ts";

/** `icon` for close or back chrome, `fab` for a floating action button. */
export type IconButtonSize = "icon" | "fab";

/**
 * `accent` tints the glass and fills the fallback with the accent colour. `plain` is a bare glyph
 * with no glass, legible only on the background or on a `ScrollHeader`'s band, never over content.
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
  isDisabled = false,
  accessibilityLabel,
  onPress,
  className,
  testID,
}: IconButtonProps): ReactNode {
  const { pressHaptics, pressScale } = useUi("IconButton");
  const { dimClassName, dimProps } = usePressDim();
  const glass = useLiquidGlassView("IconButton");
  const accentColor = useThemeColor("accent");
  const borderColor = useThemeColor("border");
  const colorScheme = usePaintedScheme();

  const { diameter, className: sizeClassName, iconSize, haptic } = SIZES[size];
  // Without a hairline an untinted disc over a flat background shows no edge.
  const hasHairline = variant === "default";

  const handlePress = () => {
    pressHaptics[haptic]();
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

  if (glass.renders && variant !== "plain") {
    return (
      <glass.View
        {...(className === undefined ? {} : { className })}
        style={{
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          borderWidth: hasHairline ? 1 : 0,
          borderColor,
        }}
        glassEffectStyle="regular"
        colorScheme={colorScheme}
        // The glass gives the native press feedback, so this path skips HeroUI's scale animation.
        isInteractive={!isDisabled}
        {...(variant === "accent" ? { tintColor: accentColor } : {})}>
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
      className={
        cn(
          sizeClassName,
          "rounded-full",
          hasHairline && "border border-border",
          className,
          dimClassName,
        ) || ""
      }
      isDisabled={isDisabled}
      {...appPressProps(pressScale)}
      {...dimProps}
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      testID={testID}>
      {symbol}
    </Button>
  );
}

/**
 * `default` is untinted glass behind a hairline with the label in the accent colour; `accent` tints
 * the glass with the accent and fills the fallback with it.
 */
export type CapsuleButtonVariant = "default" | "accent";

/**
 * A 36 pt capsule. The 4 pt `hitSlop` on each edge takes the tap target to Apple's 44 pt where the
 * parent leaves 4 pt around it: a touch area never reaches past its view's parent. So on glass the
 * `Pressable` wraps the glass view, never sits inside it.
 */
const CAPSULE = { height: 36, paddingHorizontal: 16, hitSlop: 4 } as const;

const CAPSULE_LABEL_COLOR: Record<CapsuleButtonVariant, string> = {
  default: "text-accent",
  accent: "text-accent-foreground",
};

export type CapsuleButtonProps = {
  /** The button's whole content, and what VoiceOver reads unless `accessibilityLabel` is given. */
  label: string;
  variant?: CapsuleButtonVariant;
  isDisabled?: boolean;
  /** Overrides `label` for VoiceOver. */
  accessibilityLabel?: string;
  onPress?: () => void;
  className?: string;
  testID?: string;
};

/**
 * A text button in a capsule on iOS 26 Liquid Glass, for chrome such as a "Now" that brings a view
 * back to the present. Where glass cannot render it is HeroUI's `Button`, as `IconButton` is.
 */
export function CapsuleButton({
  label,
  variant = "default",
  isDisabled = false,
  accessibilityLabel,
  onPress,
  className,
  testID,
}: CapsuleButtonProps): ReactNode {
  const { pressHaptics, pressScale } = useUi("CapsuleButton");
  const { dimClassName, dimProps } = usePressDim();
  const glass = useLiquidGlassView("CapsuleButton");
  const accentColor = useThemeColor("accent");
  const borderColor = useThemeColor("border");
  const colorScheme = usePaintedScheme();

  const hasHairline = variant === "default";
  const labelClassName = cn("text-[15px] font-semibold", CAPSULE_LABEL_COLOR[variant]) || "";
  const spokenLabel = accessibilityLabel === undefined ? {} : { accessibilityLabel };

  const handlePress = () => {
    pressHaptics.light();
    onPress?.();
  };

  if (glass.renders) {
    return (
      <Pressable
        {...(className === undefined ? {} : { className })}
        hitSlop={CAPSULE.hitSlop}
        disabled={isDisabled}
        onPress={handlePress}
        accessibilityRole="button"
        {...spokenLabel}
        accessibilityState={{ disabled: isDisabled }}
        testID={testID}>
        <glass.View
          style={{
            height: CAPSULE.height,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: CAPSULE.paddingHorizontal,
            borderRadius: CAPSULE.height / 2,
            borderWidth: hasHairline ? 1 : 0,
            borderColor,
          }}
          glassEffectStyle="regular"
          colorScheme={colorScheme}
          isInteractive={!isDisabled}
          {...(variant === "accent" ? { tintColor: accentColor } : {})}>
          <Text className={labelClassName}>{label}</Text>
        </glass.View>
      </Pressable>
    );
  }

  return (
    <Button
      variant={BUTTON_VARIANT[variant]}
      size="sm"
      hitSlop={CAPSULE.hitSlop}
      className={
        cn(
          "h-9 rounded-full px-4",
          hasHairline && "border border-border",
          className,
          dimClassName,
        ) || ""
      }
      isDisabled={isDisabled}
      {...appPressProps(pressScale)}
      {...dimProps}
      onPress={handlePress}
      {...spokenLabel}
      testID={testID}>
      <Button.Label className={labelClassName}>{label}</Button.Label>
    </Button>
  );
}
