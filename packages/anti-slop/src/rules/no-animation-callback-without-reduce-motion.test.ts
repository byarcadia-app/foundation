import { RuleTester } from "oxlint/plugins-dev";

import { noAnimationCallbackWithoutReduceMotionRule } from "./no-animation-callback-without-reduce-motion.ts";

function missing(name: string) {
  return [{ messageId: "missingReduceMotion", data: { name } }];
}

new RuleTester().run(
  "no-animation-callback-without-reduce-motion",
  noAnimationCallbackWithoutReduceMotionRule,
  {
    valid: [
      { name: "no callback", code: "sv.set(withTiming(1, { duration: 300 }));" },
      {
        name: "a callback and reduceMotion in the config",
        code: "sv.set(withTiming(1, { duration: 1200, reduceMotion: ReduceMotion.Never }, (done) => {}));",
      },
      {
        name: "a shared config spread beside reduceMotion",
        code: "sv.set(withTiming(1, { ...ARRIVE, reduceMotion: ReduceMotion.System }, done));",
      },
      {
        name: "a quoted reduceMotion key",
        code: 'sv.set(withSpring(0, { "reduceMotion": ReduceMotion.Never }, done));',
      },
      {
        name: "an explicitly undefined callback",
        code: "sv.set(withTiming(1, { duration: 300 }, undefined));",
      },
      {
        name: "withDecay states it in its first argument",
        code: "sv.set(withDecay({ velocity: v, reduceMotion: ReduceMotion.System }, done));",
      },
      {
        name: "another member of a reanimated namespace",
        code: 'import * as Reanimated from "react-native-reanimated"; const sv = Reanimated.useSharedValue(0);',
      },
      {
        name: "withTiming on an object never imported from reanimated",
        code: "sv.set(Motion.withTiming(1, {}, done));",
      },
    ],
    invalid: [
      {
        name: "a callback and no reduceMotion",
        code: "sv.set(withTiming(1, { duration: 1200 }, (done) => {}));",
        errors: missing("withTiming"),
      },
      {
        name: "withSpring with a callback",
        code: "sv.set(withSpring(0, { damping: 30 }, done));",
        errors: missing("withSpring"),
      },
      {
        name: "withDecay with a callback",
        code: "sv.set(withDecay({ velocity: v }, done));",
        errors: missing("withDecay"),
      },
      {
        name: "a config bound to a name",
        code: "sv.set(withTiming(1, ARRIVE, (done) => {}));",
        errors: missing("withTiming"),
      },
      {
        name: "no config at all",
        code: "sv.set(withTiming(1, undefined, done));",
        errors: missing("withTiming"),
      },
      {
        name: "a computed reduceMotion key",
        code: "sv.set(withTiming(1, { [key]: ReduceMotion.Never }, done));",
        errors: missing("withTiming"),
      },
      {
        name: "a renamed import",
        code: 'import { withTiming as timing } from "react-native-reanimated"; sv.set(timing(1, {}, done));',
        errors: missing("withTiming"),
      },
      {
        name: "through a namespace",
        code: 'import * as Reanimated from "react-native-reanimated"; sv.set(Reanimated.withTiming(1, {}, done));',
        errors: missing("withTiming"),
      },
    ],
  },
);
