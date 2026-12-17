// The `Button` the rule sends an app to: HeroUI's, wrapped with the haptic and the app's press.
import { Button as HeroButton } from "heroui-native";
import type { ButtonRootProps } from "heroui-native";
import type { ReactNode } from "react";
import type { GestureResponderEvent } from "react-native";

import { useUi } from "#src/provider/ui-provider.tsx";

import { mergeAppPress } from "./press-feedback.ts";

export type ButtonProps = ButtonRootProps & {
  /** A function only: HeroUI's prop also admits a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
};

function HapticButton(props: ButtonProps): ReactNode {
  const { haptics, pressScale } = useUi("Button");

  const onPress = (event: GestureResponderEvent) => {
    haptics.light();
    props.onPress?.(event);
  };

  if (props.feedbackVariant === "none") {
    return <HeroButton {...props} onPress={onPress} />;
  }

  const animation = mergeAppPress(props.animation, pressScale);
  return (
    <HeroButton {...props} {...(animation === undefined ? {} : { animation })} onPress={onPress} />
  );
}

/**
 * HeroUI's `Button` with the provider's light haptic and `pressFeedback` on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export const Button: ((props: ButtonProps) => ReactNode) & { Label: typeof HeroButton.Label } =
  Object.assign(HapticButton, { Label: HeroButton.Label });
