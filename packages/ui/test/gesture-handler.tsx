import type { ReactElement, ReactNode } from "react";
import type { ViewStyle } from "react-native";

/** gesture-handler's root, drawn as a `div` that keeps its style. */
export function GestureHandlerRootView({
  children,
  style,
}: {
  children?: ReactNode;
  style?: ViewStyle;
}): ReactElement {
  return (
    <div data-testid="gesture-root" data-style={JSON.stringify(style)}>
      {children}
    </div>
  );
}
