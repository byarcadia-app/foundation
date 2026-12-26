import { cn } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { IconButton } from "#src/buttons/icon-button.tsx";
import type { IconButtonVariant } from "#src/buttons/icon-button.tsx";
import { goBackOrHome } from "#src/navigation/navigation.ts";
import type { UiHref } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

export type BackHeaderProps = {
  /** An SF Symbol name; `xmark` with the `default` variant closes a surface instead. */
  icon?: string;
  /** `plain` is a bare glyph on the background, never over content. */
  variant?: IconButtonVariant;
  /** Where the press goes when nothing is under the screen. */
  fallbackHref?: UiHref;
  /** Required: nothing else describes an icon-only button. */
  accessibilityLabel: string;
  testID?: string;
  /** Replaces the router's back, where back is not a pop, such as a mode of the screen under it. */
  onPress?: () => void;
} & (
  | {
      side?: "start";
      /** The slot opposite the button, such as a step counter or an action. */
      children?: ReactNode;
    }
  | {
      /** The end corner, to close a surface from the right; it takes no slot. */
      side: "end";
      children?: never;
    }
);

/** The row above a standalone screen: the back chevron, and whatever the screen puts opposite it. */
export function BackHeader({
  icon = "chevron.left",
  variant = "plain",
  fallbackHref = "/",
  accessibilityLabel,
  testID,
  onPress,
  side = "start",
  children,
}: BackHeaderProps): ReactNode {
  const { router } = useUi("BackHeader");

  const goBack = () => {
    goBackOrHome(router, fallbackHref);
  };

  return (
    <View
      className={
        cn(
          "flex-row items-center pb-2",
          // A disc stands 16 pt from the edge; a bare glyph's 44 pt box insets it, so it takes 8.
          variant === "plain" ? "px-2" : "px-4",
          side === "end" ? "justify-end" : "justify-between",
        ) || ""
      }>
      <IconButton
        icon={icon}
        variant={variant}
        accessibilityLabel={accessibilityLabel}
        {...(testID === undefined ? {} : { testID })}
        onPress={onPress ?? goBack}
      />
      {side === "end" ? null : children}
    </View>
  );
}
