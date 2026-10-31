import { RuleTester } from "oxlint/plugins-dev";

import { noReanimatedRunOnRule } from "./no-reanimated-run-on.ts";

const toRN = [
  { messageId: "reanimatedRunOn", data: { imported: "runOnJS", replacement: "scheduleOnRN" } },
];
const toUI = [
  { messageId: "reanimatedRunOn", data: { imported: "runOnUI", replacement: "scheduleOnUI" } },
];

new RuleTester().run("no-reanimated-run-on", noReanimatedRunOnRule, {
  valid: [
    {
      name: "the worklets scheduling pair",
      code: 'import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";',
    },
    {
      name: "another reanimated export",
      code: 'import { useSharedValue } from "react-native-reanimated";',
    },
    { name: "runOnJS from elsewhere", code: 'import { runOnJS } from "./legacy";' },
    {
      name: "another member of a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; const sv = Reanimated.useSharedValue(0);',
    },
    { name: "runOnJS on an object never imported", code: "Legacy.runOnJS(done)();" },
  ],
  invalid: [
    { name: "runOnJS", code: 'import { runOnJS } from "react-native-reanimated";', errors: toRN },
    { name: "runOnUI", code: 'import { runOnUI } from "react-native-reanimated";', errors: toUI },
    {
      name: "a renamed import",
      code: 'import { runOnJS as toJS } from "react-native-reanimated";',
      errors: toRN,
    },
    {
      name: "through a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; Reanimated.runOnJS(done)();',
      errors: toRN,
    },
    {
      name: "a bracketed namespace member",
      code: 'import * as Reanimated from "react-native-reanimated"; Reanimated["runOnUI"](work)();',
      errors: toUI,
    },
  ],
});
