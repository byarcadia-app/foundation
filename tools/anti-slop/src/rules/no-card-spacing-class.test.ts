import { RuleTester } from "oxlint/plugins-dev";

import { noCardSpacingClassRule } from "./no-card-spacing-class.ts";

function lost(utility: string) {
  return [{ messageId: "cardSpacingClass", data: { utility } }];
}

const HEROUI = 'import { Card } from "heroui-native";';

new RuleTester().run("no-card-spacing-class", noCardSpacingClassRule, {
  valid: [
    { name: "classes the surface keeps", code: `${HEROUI} <Card className="gap-4 bg-surface" />;` },
    { name: "padding on another element", code: '<View className="p-4 rounded-xl" />;' },
    {
      name: "a compound part is not the surface",
      code: `${HEROUI} <Card.Body className="p-4" />;`,
    },
    { name: "the box through style", code: `${HEROUI} <Card style={CARD_BOX} />;` },
    {
      name: "a card of the app's own",
      code: 'import { Card } from "./card"; <Card className="p-4" />;',
    },
    { name: "a card never imported", code: '<Card className="p-4" />;' },
    {
      name: "an object member is out of reach",
      code: `${HEROUI} const CLASSES = { roomy: "p-6" }; <Card className={CLASSES.roomy} />;`,
    },
    {
      name: "a let binding is not followed",
      code: `${HEROUI} let cls = "p-4"; <Card className={cls} />;`,
    },
  ],
  invalid: [
    { name: "padding", code: `${HEROUI} <Card className="gap-2 p-4" />;`, errors: lost("p-4") },
    {
      name: "only the first loser is reported",
      code: `${HEROUI} <Card className="px-3 rounded-xl" />;`,
      errors: lost("px-3"),
    },
    {
      name: "a bare radius",
      code: `${HEROUI} <Card className="rounded" />;`,
      errors: lost("rounded"),
    },
    {
      name: "overflow",
      code: `${HEROUI} <Card className="overflow-hidden" />;`,
      errors: lost("overflow-hidden"),
    },
    {
      name: "a variant",
      code: `${HEROUI} <Card className="dark:pt-6" />;`,
      errors: lost("dark:pt-6"),
    },
    {
      name: "a renamed card",
      code: 'import { Card as Surface } from "heroui-native"; <Surface className="p-4" />;',
      errors: lost("p-4"),
    },
    {
      name: "an expression-free template",
      code: `${HEROUI} <Card className={\`rounded-2xl\`} />;`,
      errors: lost("rounded-2xl"),
    },
    {
      name: "a string inside a class helper",
      code: `${HEROUI} <Card className={cn("gap-2", "pb-4")} />;`,
      errors: lost("pb-4"),
    },
    {
      name: "through a const",
      code: `${HEROUI} const CLS = "gap-2 pe-4"; <Card className={CLS} />;`,
      errors: lost("pe-4"),
    },
    {
      name: "a const picking a class",
      code: `${HEROUI} const CLS = compact ? "p-2" : "gap-2"; <Card className={CLS} />;`,
      errors: lost("p-2"),
    },
    {
      name: "a const holding cn()",
      code: `${HEROUI} const CLS = cn("gap-2", "rounded-xl"); <Card className={CLS} />;`,
      errors: lost("rounded-xl"),
    },
    {
      name: "an important modifier in front",
      code: `${HEROUI} <Card className="!p-4" />;`,
      errors: lost("!p-4"),
    },
    {
      name: "an important modifier behind a variant",
      code: `${HEROUI} <Card className="dark:rounded-xl!" />;`,
      errors: lost("dark:rounded-xl!"),
    },
    {
      name: "a key of a class helper's object",
      code: `${HEROUI} <Card className={cn({ "px-4": roomy })} />;`,
      errors: lost("px-4"),
    },
  ],
});
