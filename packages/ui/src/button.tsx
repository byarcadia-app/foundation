// The `Button` the rule sends an app to: HeroUI's, wrapped with the haptic.
// oxlint-disable-next-line anti-slop/no-heroui-button-outside-button
import { Button as HeroButton } from "heroui-native";
import type { ButtonRootProps } from "heroui-native";
import type { ReactNode } from "react";
import type { GestureResponderEvent } from "react-native";

import { useUi } from "./ui-provider.tsx";

export type ButtonProps = ButtonRootProps & {
  /** A function only: HeroUI's prop also admits a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
};

function HapticButton(props: ButtonProps): ReactNode {
  const { haptics } = useUi("Button");

  return (
    <HeroButton
      {...props}
      onPress={(event: GestureResponderEvent) => {
        haptics.light();
        props.onPress?.(event);
      }}
    />
  );
}

/**
 * HeroUI's `Button`, its props untouched, with the provider's light haptic on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export const Button: ((props: ButtonProps) => ReactNode) & { Label: typeof HeroButton.Label } =
  Object.assign(HapticButton, { Label: HeroButton.Label });
