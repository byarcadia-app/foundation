import { RuleTester } from "oxlint/plugins-dev";

import { noAnimatedColorRule } from "./no-animated-color.ts";

function animated(...properties: string[]) {
  return properties.map((property) => ({ messageId: "animatedColorProperty", data: { property } }));
}

const interpolated = [{ messageId: "interpolateColor" }];

new RuleTester().run("no-animated-color", noAnimatedColorRule, {
  valid: [
    {
      name: "opacity animates",
      code: "const style = useAnimatedStyle(() => ({ opacity: progress.get() }));",
    },
    {
      name: "a text color is not one of the two",
      code: "const style = useAnimatedStyle(() => ({ color: tint }));",
    },
    {
      name: "a style built elsewhere and returned by name",
      code: "const style = useAnimatedStyle(() => { const next = { backgroundColor: tint }; return next; });",
    },
    {
      name: "a nested function's return is its own",
      code: 'const style = useAnimatedStyle(() => { const pick = () => ({ backgroundColor: "red" }); return { opacity: 1 }; });',
    },
    {
      name: "another reanimated export",
      code: 'import { interpolate, useAnimatedStyle } from "react-native-reanimated";',
    },
    {
      name: "interpolateColor from elsewhere",
      code: 'import { interpolateColor } from "./palette";',
    },
    {
      name: "another member of a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; const sv = Reanimated.useSharedValue(0);',
    },
    {
      name: "interpolateColor on an object never imported from reanimated",
      code: "const tint = Reanimated.interpolateColor(progress, [0, 1], [a, b]);",
    },
  ],
  invalid: [
    {
      name: "a background color in an arrow body",
      code: "const style = useAnimatedStyle(() => ({ backgroundColor: tint.get() }));",
      errors: animated("backgroundColor"),
    },
    {
      name: "a quoted border color",
      code: 'const style = useAnimatedStyle(() => ({ "borderColor": tint.get() }));',
      errors: animated("borderColor"),
    },
    {
      name: "a return inside an if",
      code: "const style = useAnimatedStyle(() => { if (active) { return { borderColor: on }; } return { opacity: 1 }; });",
      errors: animated("borderColor"),
    },
    {
      name: "both branches of a conditional",
      code: "const style = useAnimatedStyle(() => active ? { backgroundColor: on } : { backgroundColor: off });",
      errors: animated("backgroundColor", "backgroundColor"),
    },
    {
      name: "a logical expression",
      code: "const style = useAnimatedStyle(() => active && { borderColor: on });",
      errors: animated("borderColor"),
    },
    {
      name: "a function expression",
      code: "const style = useAnimatedStyle(function () { return { backgroundColor: tint }; });",
      errors: animated("backgroundColor"),
    },
    {
      name: "a named interpolateColor",
      code: 'import { interpolateColor, useAnimatedStyle } from "react-native-reanimated";',
      errors: interpolated,
    },
    {
      name: "interpolateColor through a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; const tint = Reanimated.interpolateColor(progress, [0, 1], [a, b]);',
      errors: interpolated,
    },
    {
      name: "useAnimatedStyle through a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; const style = Reanimated.useAnimatedStyle(() => ({ backgroundColor: tint }));',
      errors: animated("backgroundColor"),
    },
  ],
});
