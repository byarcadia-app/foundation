import { RuleTester } from "oxlint/plugins-dev";

import { noPressableAroundChipRule } from "./no-pressable-around-chip.ts";

const errors = [{ messageId: "pressableAroundChip" }];
const HEROUI = 'import { Card, Chip } from "heroui-native";';

new RuleTester().run("no-pressable-around-chip", noPressableAroundChipRule, {
  valid: [
    { name: "onPress on the chip", code: `${HEROUI} <Chip onPress={select} />;` },
    { name: "a chip in a plain view", code: `${HEROUI} <View><Chip /></View>;` },
    {
      name: "a pressable card with a chip further down",
      code: `${HEROUI} <Pressable onPress={open}><Card><Chip /></Card></Pressable>;`,
    },
    { name: "a pressable around text", code: "<Pressable onPress={open}><Text /></Pressable>;" },
    {
      name: "a chip of the app's own",
      code: 'import { Chip } from "./chip"; <Pressable onPress={select}><Chip /></Pressable>;',
    },
    { name: "a chip never imported", code: "<Pressable onPress={select}><Chip /></Pressable>;" },
  ],
  invalid: [
    {
      name: "a Pressable",
      code: `${HEROUI} <Pressable onPress={select}><Chip /></Pressable>;`,
      errors,
    },
    {
      name: "a TouchableOpacity",
      code: `${HEROUI} <TouchableOpacity onPress={select}><Chip /></TouchableOpacity>;`,
      errors,
    },
    {
      name: "a TouchableWithoutFeedback",
      code: `${HEROUI} <TouchableWithoutFeedback onPress={select}><Chip /></TouchableWithoutFeedback>;`,
      errors,
    },
    {
      name: "a renamed chip",
      code: 'import { Chip as Tag } from "heroui-native"; <Pressable onPress={select}><Tag /></Pressable>;',
      errors,
    },
    {
      name: "two chips, one report",
      code: `${HEROUI} <Pressable onPress={select}><Chip /><Chip /></Pressable>;`,
      errors,
    },
  ],
});
