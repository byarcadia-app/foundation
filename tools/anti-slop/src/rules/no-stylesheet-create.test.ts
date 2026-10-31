import { RuleTester } from "oxlint/plugins-dev";

import { noStyleSheetCreateRule } from "./no-stylesheet-create.ts";

const errors = [{ messageId: "styleSheetCreate" }];

new RuleTester().run("no-stylesheet-create", noStyleSheetCreateRule, {
  valid: [
    { name: "absoluteFill", code: "const fill = StyleSheet.absoluteFill;" },
    { name: "hairlineWidth", code: "const width = StyleSheet.hairlineWidth;" },
    { name: "create on something else", code: "const store = Zustand.create(() => ({}));" },
  ],
  invalid: [
    { name: "StyleSheet.create", code: "const styles = StyleSheet.create({ row: {} });", errors },
    { name: "taken without a call", code: "const make = StyleSheet.create;", errors },
    {
      name: "a bracketed member",
      code: 'const styles = StyleSheet["create"]({ row: {} });',
      errors,
    },
    {
      name: "through a namespace",
      code: "const styles = RN.StyleSheet.create({ row: {} });",
      errors,
    },
  ],
});
