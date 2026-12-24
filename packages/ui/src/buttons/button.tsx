// The `Button` the rule sends an app to: HeroUI's, wrapped with the haptic and the app's press.
import { Button as HeroButton, cn } from "heroui-native";
import type { ButtonRootProps } from "heroui-native";
import type { ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import type { GestureResponderEvent } from "react-native";

import { useIsAx } from "#src/dynamic-type/use-is-ax.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { mergeAppPress } from "./press-feedback.ts";
import { usePressDim } from "./use-press-dim.ts";

export type ButtonProps = ButtonRootProps & {
  /** Functions only: HeroUI's props also admit a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  onPressOut?: (event: GestureResponderEvent) => void;
};

/** HeroUI fixes each size's height, which drops the lines a wrapped label has no room for. */
const FLOOR = {
  sm: "h-auto min-h-10",
  md: "h-auto min-h-12",
  lg: "h-auto min-h-14",
} as const;

const HEIGHT_CLASS = /(?:^|[\s:!])(?:h|min-h|max-h|size)-/;
const HEIGHT_KEYS = ["height", "minHeight", "maxHeight"];

/** Whether the app sets the height itself. A `style` function is not read. */
function hasOwnHeight(className: string, style: ButtonProps["style"]): boolean {
  const styles: unknown[] = [style];
  return (
    HEIGHT_CLASS.test(className) ||
    styles
      .flat(Number.POSITIVE_INFINITY)
      .some((box) => HEIGHT_KEYS.some((key) => key in Object(box)))
  );
}

/**
 * Above the default text size the fixed height becomes the floor. Below the AX sizes it is added
 * only where the app sets no height, and with no padding, so that a button whose label fits keeps
 * its height.
 */
function useGrownClassName({
  size = "md",
  isIconOnly,
  className = "",
  style,
}: ButtonProps): string | undefined {
  const { fontScale } = useWindowDimensions();
  const isAx = useIsAx();
  const keepsHeight = !isAx && (fontScale <= 1 || hasOwnHeight(className, style));
  if (isIconOnly === true || keepsHeight) {
    return undefined;
  }
  return cn(FLOOR[size], isAx && "py-2", className) ?? "";
}

function HapticButton(ownProps: ButtonProps): ReactNode {
  const { pressHaptics, pressScale } = useUi("Button");
  const grown = useGrownClassName(ownProps);
  const props = grown === undefined ? ownProps : { ...ownProps, className: grown };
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
