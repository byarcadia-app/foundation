import { useState } from "react";
import type { GestureResponderEvent } from "react-native";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";

type PressHandler = (event: GestureResponderEvent) => void;

/** The call site's own handlers, which the dim calls before it changes. */
type OwnPress = { onPressIn?: PressHandler; onPressOut?: PressHandler };

type PressDim = {
  /** The dimmed look while a finger is down; `false` the rest of the time. */
  dimClassName: string | false;
  /** For the HeroUI pressable; empty without Reduce Motion, where HeroUI shows the press. */
  dimProps: { onPressIn?: PressHandler; onPressOut?: PressHandler };
};

const NO_DIM: PressDim = { dimClassName: false, dimProps: {} };

/**
 * The press of a HeroUI pressable under Reduce Motion: it dims at once and nothing moves. HeroUI
 * turns its highlight off there with the scale, and no config keeps the one without the other.
 */
export function usePressDim({ onPressIn, onPressOut }: OwnPress = {}): PressDim {
  const isReduceMotion = useReduceMotion();
  const [isPressed, setIsPressed] = useState(false);

  if (!isReduceMotion) {
    return NO_DIM;
  }

  return {
    dimClassName: isPressed && "opacity-60",
    dimProps: {
      onPressIn: (event) => {
        onPressIn?.(event);
        setIsPressed(true);
      },
      onPressOut: (event) => {
        onPressOut?.(event);
        setIsPressed(false);
      },
    },
  };
}
