// The `Button` the rule sends an app to: HeroUI's, wrapped with the haptic and the app's press.
import { Button as HeroButton, cn } from "heroui-native";
import type { ButtonRootProps } from "heroui-native";
import type { ReactNode } from "react";
import type { GestureResponderEvent } from "react-native";

import { useUi } from "#src/provider/ui-provider.tsx";

import { mergeAppPress } from "./press-feedback.ts";
import { usePressDim } from "./use-press-dim.ts";

export type ButtonProps = ButtonRootProps & {
  /** Functions only: HeroUI's props also admit a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  onPressOut?: (event: GestureResponderEvent) => void;
};

function HapticButton(props: ButtonProps): ReactNode {
  const { pressHaptics, pressScale } = useUi("Button");
  const { dimClassName, dimProps } = usePressDim(props);

  const onPress = (event: GestureResponderEvent) => {
    pressHaptics.light();
    props.onPress?.(event);
  };

  if (props.feedbackVariant === "none") {
    return <HeroButton {...props} onPress={onPress} />;
  }

  const animation = mergeAppPress(props.animation, pressScale);
  const isPressOff = animation === false || animation === "disabled" || animation === "disable-all";
  return (
    <HeroButton
      {...props}
      {...(animation === undefined ? {} : { animation })}
      {...(isPressOff ? {} : dimProps)}
      {...(isPressOff || dimClassName === false
        ? {}
        : { className: cn(props.className, dimClassName) ?? "" })}
      onPress={onPress}
    />
  );
}

/**
 * HeroUI's `Button` with the provider's light haptic and `pressFeedback` on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export const Button: ((props: ButtonProps) => ReactNode) & { Label: typeof HeroButton.Label } =
  Object.assign(HapticButton, { Label: HeroButton.Label });
