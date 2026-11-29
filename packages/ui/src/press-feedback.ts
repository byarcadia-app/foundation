import type { ButtonRootProps, PressableFeedbackScaleAnimation } from "heroui-native";
import type { WithTimingConfig } from "react-native-reanimated";

/** The press of every HeroUI pressable of the app, which HeroUI reads per component alone. */
export type PressFeedback = {
  /** The scale while pressed, such as 0.97: the same depth at every width. */
  scale: number;
  /** Milliseconds to the scale and back. */
  duration: number;
  /** A Reanimated easing; HeroUI's `Easing.out(Easing.ease)` when absent. */
  easing?: NonNullable<WithTimingConfig["easing"]>;
};

/** HeroUI's scale animation as an object: the one shape that carries a value. */
export type ScaleConfig = Exclude<PressableFeedbackScaleAnimation, boolean | "disabled">;

/** The provider's press as HeroUI's scale animation; HeroUI's default timing fills what it leaves. */
export function toScaleAnimation({ scale, duration, easing }: PressFeedback): ScaleConfig {
  return {
    value: scale,
    timingConfig: easing === undefined ? { duration } : { duration, easing },
    // HeroUI deepens a narrow press by `300 / width`: 0.97 would reach 0.80 on a 44 pt button.
    ignoreScaleCoefficient: true,
  };
}

/** The `animation` prop a HeroUI pressable of the Package spreads: none without the app's press. */
export function pressAnimationProps(scale: ScaleConfig | undefined): {
  animation?: { scale: ScaleConfig };
} {
  return scale === undefined ? {} : { animation: { scale } };
}

type ButtonAnimation = ButtonRootProps["animation"];

/**
 * The call site's `animation` with the provider's scale under it: a scale object merges over it
 * field by field, and an `animation` or `scale` that turns the press off keeps it off.
 */
export function withPressFeedback(
  animation: ButtonAnimation,
  scale: ScaleConfig | undefined,
): ButtonAnimation {
  if (scale === undefined) {
    return animation;
  }
  if (animation === undefined || animation === true) {
    return { scale };
  }
  if (animation === false || animation === "disabled" || animation === "disable-all") {
    return animation;
  }
  const own = animation.scale;
  if (own === false || own === "disabled") {
    return animation;
  }
  if (own === undefined || own === true) {
    return { ...animation, scale };
  }
  return {
    ...animation,
    scale: { ...scale, ...own, timingConfig: { ...scale.timingConfig, ...own.timingConfig } },
  };
}
