import { cn } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";

const EDGE_CLASS = {
  top: "top-0 bg-linear-to-b from-background to-background/0",
  bottom: "bottom-0 bg-linear-to-b from-background/0 to-background",
} as const;

export type EdgeFadeProps = {
  /** The edge of the parent the fade sits on: the background is full there and clear inwards. */
  edge: "top" | "bottom";
  /** How far the fade reaches into the parent, in points. */
  height: number;
  /** Classes merged after the fade's own. */
  className?: string;
};

/**
 * Content fades into the background at a scroll view's edge, so it is not cut off. It lies over
 * the parent's `edge` and takes no touch; the parent is positioned.
 */
export function EdgeFade({ edge, height, className }: EdgeFadeProps): ReactNode {
  return (
    <View
      pointerEvents="none"
      className={cn("absolute inset-x-0", EDGE_CLASS[edge], className) ?? ""}
      style={{ height }}
    />
  );
}
