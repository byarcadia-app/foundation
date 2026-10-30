import { RuleTester } from "oxlint/plugins-dev";

import { noDynamicClassNameRule } from "./no-dynamic-class-name.ts";

const errors = [{ messageId: "dynamicClassName" }];

new RuleTester().run("no-dynamic-class-name", noDynamicClassNameRule, {
  valid: [
    { name: "a literal", code: '<View className="p-4" />' },
    { name: "an expression-free template", code: "<View className={`p-4`} />" },
    {
      name: "whole literals picked at runtime",
      code: '<View className={active ? "bg-accent" : "bg-surface"} />',
    },
    { name: "a record keyed by the variant", code: "<View className={TONE_CLASSES[tone]} />" },
    {
      name: "a record keyed by a template",
      code: "<View className={SIZE_CLASSES[`${variant}-${size}`]} />",
    },
    {
      name: "a const read for its length inside a class",
      code: 'const label = `${count} items`; const text = <Text className={label.length > 20 ? "text-sm" : "text-base"} />;',
    },
    {
      name: "a template that never reaches a class",
      code: "const label = `Hi ${name}`; const text = <Text>{label}</Text>;",
    },
    { name: "a concatenation that never reaches a class", code: 'const key = prefix + "-row";' },
    {
      name: "a CSS variable name built at runtime",
      code: "const color = useCSSVariable(`--color-${name}`);",
    },
    {
      name: "a template in a child of a classed element",
      code: '<View className="p-4"><Text>{`Hi ${name}`}</Text></View>',
    },
  ],
  invalid: [
    { name: "a template", code: "<View className={`bg-${color}-500`} />", errors },
    { name: "a concatenation", code: '<View className={"p-" + size} />', errors },
    {
      name: "a concatenation ending in a string",
      code: '<View className={size + "px"} />',
      errors,
    },
    {
      name: "a *ClassName prop",
      code: "<ScrollView contentContainerClassName={`gap-${gap}`} />",
      errors,
    },
    { name: "inside cn()", code: '<View className={cn("flex", `gap-${gap}`)} />', errors },
    {
      name: "through a const",
      code: "const tone = `text-${level}`; const text = <Text className={tone} />;",
      errors,
    },
    {
      name: "a const holding cn()",
      code: 'const tone = cn("text-sm", `text-${level}`); const text = <Text className={tone} />;',
      errors,
    },
    {
      name: "a const picking a template",
      code: 'const tone = active ? `bg-${color}` : "bg-surface"; const view = <View className={tone} />;',
      errors,
    },
  ],
});
