import { RuleTester } from "oxlint/plugins-dev";

import { noSharedValuePropertyAccessRule } from "./no-shared-value-property-access.ts";

function accessed(name: string) {
  return [{ messageId: "sharedValuePropertyAccess", data: { name } }];
}

new RuleTester().run("no-shared-value-property-access", noSharedValuePropertyAccessRule, {
  valid: [
    { name: "get and set", code: "const sv = useSharedValue(0); sv.set(sv.get() + 1);" },
    {
      name: "a plain object with a value",
      code: "const field = { value: 1 }; const read = field.value;",
    },
    {
      name: "a value from another hook",
      code: "const input = useTextInput(); const read = input.value;",
    },
    {
      name: "a parameter shadowing a shared value",
      code: "const sv = useSharedValue(0); function read(sv) { return sv.value; }",
    },
  ],
  invalid: [
    {
      name: "a read",
      code: "const sv = useSharedValue(0); const read = sv.value;",
      errors: accessed("sv"),
    },
    {
      name: "an assignment",
      code: "const offset = useSharedValue(0); offset.value = 10;",
      errors: accessed("offset"),
    },
    {
      name: "a bracketed read",
      code: 'const sv = useSharedValue(0); const read = sv["value"];',
      errors: accessed("sv"),
    },
    {
      name: "from an inner function",
      code: "const offset = useSharedValue(0); const onEnd = () => { offset.value += 1; };",
      errors: accessed("offset"),
    },
    {
      name: "under another local name",
      code: 'import { useSharedValue as useSV } from "react-native-reanimated"; const sv = useSV(0); const read = sv.value;',
      errors: accessed("sv"),
    },
    {
      name: "through a namespace",
      code: 'import * as Reanimated from "react-native-reanimated"; const sv = Reanimated.useSharedValue(0); const read = sv.value;',
      errors: accessed("sv"),
    },
  ],
});
