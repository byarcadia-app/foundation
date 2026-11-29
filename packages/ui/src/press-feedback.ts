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

/** The app's `PressFeedback` in HeroUI's form: its scale animation as an object, for `ui` alone. */
export type HeroScale = Exclude<PressableFeedbackScaleAnimation, boolean | "disabled">;

/**
 * `PressFeedback` read field by field, as `UiProvider` keys its memo: `easing` is present and may
 * be `undefined`, which `exactOptionalPropertyTypes` keeps apart from an absent one.
 */
type PressFields = Omit<PressFeedback, "easing"> & { easing: PressFeedback["easing"] | undefined };

/** The app's press as HeroUI's scale animation; HeroUI's default timing fills what it leaves. */
export function toScaleAnimation({ scale, duration, easing }: PressFields): HeroScale {
  return {
    value: scale,
    timingConfig: easing === undefined ? { duration } : { duration, easing },
    // HeroUI deepens a narrow press by `300 / width`: 0.97 would reach 0.80 on a 44 pt button.
    ignoreScaleCoefficient: true,
  };
}

/** Sets the app's press on a HeroUI pressable that has no `animation` of its own: none without one. */
export function appPressProps(scale: HeroScale | undefined): {
  animation?: { scale: HeroScale };
} {
  return scale === undefined ? {} : { animation: { scale } };
}

type ButtonAnimation = ButtonRootProps["animation"];

/**
 * The call site's `animation` with the provider's scale under it: a scale object merges over it
 * field by field, and an `animation` or `scale` that turns the press off keeps it off.
 */
export function mergeAppPress(
  animation: ButtonAnimation,
  scale: HeroScale | undefined,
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
