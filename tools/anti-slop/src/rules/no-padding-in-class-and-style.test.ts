import { RuleTester } from "oxlint/plugins-dev";

import { noPaddingInClassAndStyleRule } from "./no-padding-in-class-and-style.ts";

function conflict(utility: string, key: string) {
  return [{ messageId: "paddingInClassAndStyle", data: { utility, key } }];
}

new RuleTester().run("no-padding-in-class-and-style", noPaddingInClassAndStyleRule, {
  valid: [
    {
      name: "the two on different axes",
      code: '<View className="px-4" style={{ paddingTop: 8 }} />',
    },
    {
      name: "the two on different edges of one axis",
      code: '<View className="pt-4" style={{ paddingBottom: 8 }} />',
    },
    {
      name: "the class and style of different views",
      code: '<ScrollView contentContainerClassName="pt-4" style={{ paddingTop: 0 }} />',
    },
    {
      name: "a margin, not a padding",
      code: '<View className="mt-4 pointer-events-none place-items-center" style={{ paddingTop: 0 }} />',
    },
    {
      name: "a style key named after a prototype member",
      code: '<View className="pt-4" style={{ constructor: 1, toString: 2 }} />',
    },
    {
      name: "a card's padding wholly in style",
      code: 'const BOX = { ...SURFACE, padding: 20 }; const card = <Card className="border border-border" style={BOX} />;',
    },
    {
      name: "a field's padding wholly in the class",
      code: 'const INPUT: TextStyle = { borderRadius: 24 }; const field = <TextArea className="flex-1 p-5" style={INPUT} />;',
    },
    {
      name: "a class from props is out of reach",
      code: "const Box = ({ className }) => <View className={className} style={{ paddingTop: 0 }} />;",
    },
    {
      name: "an imported style is out of reach",
      code: 'import { RESERVE } from "./reserve"; const view = <View className="pt-4" style={RESERVE} />;',
    },
    {
      name: "an animated style is out of reach",
      code: 'const animated = useAnimatedStyle(() => ({ paddingTop: 0 })); const view = <Animated.View className="pt-4" style={animated} />;',
    },
    {
      name: "a let binding is not followed",
      code: 'let inset = "pt-4"; const view = <View className={inset} style={{ paddingTop: 0 }} />;',
    },
    {
      name: "a record key holding no padding",
      code: 'const INSET = { top: "pt-4", side: "px-4" }; const view = <View className={INSET.side} style={{ paddingTop: 0 }} />;',
    },
    {
      name: "a destructured binding is not its object",
      code: 'const { inner } = { padding: 4, inner: { margin: 1 } }; const view = <View className="pt-4" style={inner} />;',
    },
  ],
  invalid: [
    {
      name: "written straight in",
      code: '<View className="pt-4" style={{ paddingTop: 0 }} />',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a class shorthand over a style edge",
      code: '<View className="p-5" style={{ paddingBottom: 8 }} />',
      errors: conflict("p-5", "paddingBottom"),
    },
    {
      name: "a style shorthand over a class edge",
      code: '<View className="pb-4" style={{ padding: 0 }} />',
      errors: conflict("pb-4", "padding"),
    },
    {
      name: "an axis against a logical edge",
      code: '<View className="px-4" style={{ paddingStart: 0 }} />',
      errors: conflict("px-4", "paddingStart"),
    },
    {
      name: "a logical utility against a physical edge",
      code: '<View className="pe-4" style={{ paddingRight: 0 }} />',
      errors: conflict("pe-4", "paddingRight"),
    },
    {
      name: "an axis against an axis",
      code: '<View className="py-2" style={{ paddingVertical: 6 }} />',
      errors: conflict("py-2", "paddingVertical"),
    },
    {
      name: "a variant",
      code: '<View className="dark:pt-6" style={{ paddingTop: 0 }} />',
      errors: conflict("dark:pt-6", "paddingTop"),
    },
    {
      name: "an important modifier",
      code: '<View className="pt-4!" style={{ paddingTop: 0 }} />',
      errors: conflict("pt-4!", "paddingTop"),
    },
    {
      name: "an expression-free template and a quoted key",
      code: '<View className={`pl-2`} style={{ "paddingLeft": 0 }} />',
      errors: conflict("pl-2", "paddingLeft"),
    },
    {
      name: "another class and style pair",
      code: '<FlatList columnWrapperClassName="px-4" columnWrapperStyle={{ paddingHorizontal: 0 }} />',
      errors: conflict("px-4", "paddingHorizontal"),
    },
    {
      name: "one report per node",
      code: '<View className="pt-4 pb-4" style={{ paddingTop: 0, paddingBottom: 0 }} />',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a guarded class inside cn",
      code: '<View className={cn("flex-1", isOn && "pl-4")} style={{ paddingLeft: 0 }} />',
      errors: conflict("pl-4", "paddingLeft"),
    },
    {
      name: "a style chosen by a conditional",
      code: '<View className="pt-4" style={isFloating ? { paddingTop: 0 } : undefined} />',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a record read by a static key",
      code: 'const INSET = { top: "pt-4", side: "px-4" }; const view = <View className={INSET.top} style={{ paddingTop: 0 }} />;',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a nested record read by keys, through satisfies",
      code: 'const BOTTOM = { tabbed: { bare: "pb-12", footed: "pb-4" } } satisfies Insets; const view = <View className={BOTTOM[padding][hasFooter ? "footed" : "bare"]} style={{ paddingBottom: 0 }} />;',
      errors: conflict("pb-12", "paddingBottom"),
    },
    {
      name: "one record read twice",
      code: 'const INSET = { top: "mt-4", side: "px-4" }; const view = <View className={cn(INSET.top, INSET.side)} style={{ paddingLeft: 0 }} />;',
      errors: conflict("px-4", "paddingLeft"),
    },
    {
      name: "a record read through optional chaining",
      code: 'const INSET = { top: "pt-4" }; const view = <View className={INSET?.top} style={{ paddingTop: 0 }} />;',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a style array",
      code: '<View className="pt-4" style={[BASE, { paddingTop: 0 }]} />',
      errors: conflict("pt-4", "paddingTop"),
    },
    {
      name: "a spread const",
      code: 'const RESERVE: ViewStyle = { paddingTop: 0 }; const view = <View className="pt-4" style={{ ...RESERVE, flex: 1 }} />;',
      errors: conflict("pt-4", "paddingTop"),
    },
  ],
});
