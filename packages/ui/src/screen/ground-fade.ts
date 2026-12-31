import { colorKit } from "heroui-native";
import type { ViewStyle } from "react-native";

/** The style of a fade from clear, at the top, into `ground`; none where classes draw the fade. */
export function groundFade(ground: string | undefined): ViewStyle {
  if (ground === undefined) {
    return {};
  }
  // The ground's own colour at no alpha: a stop of transparent black greys the fade on the way.
  const clear = colorKit.setAlpha(ground, 0).hex();
  return { experimental_backgroundImage: `linear-gradient(to bottom, ${clear}, ${ground})` };
}
