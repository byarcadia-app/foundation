import { RuleTester } from "oxlint/plugins-dev";

import { noInlineFocusEffectCallbackRule } from "./no-inline-focus-effect-callback.ts";

const errors = [{ messageId: "inlineFocusEffectCallback" }];

new RuleTester().run("no-inline-focus-effect-callback", noInlineFocusEffectCallbackRule, {
  valid: [
    { name: "a callback by name", code: "useFocusEffect(onFocus);" },
    { name: "a useCallback", code: "useFocusEffect(useCallback(() => refetch(), [refetch]));" },
    { name: "an inline callback to another hook", code: "useEffect(() => refetch(), [refetch]);" },
  ],
  invalid: [
    { name: "an arrow", code: "useFocusEffect(() => { refetch(); });", errors },
    { name: "a function expression", code: "useFocusEffect(function () { refetch(); });", errors },
  ],
});
