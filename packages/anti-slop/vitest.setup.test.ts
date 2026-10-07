import { defineRule } from "@oxlint/plugins";
import { RuleTester } from "oxlint/plugins-dev";

// A throwaway rule, never registered: it proves a rule test runs under vitest and parses TSX.
const noJsx = defineRule({
  meta: { messages: { jsx: "JSX found" } },
  create: (context) => ({
    JSXElement: (node) => {
      context.report({ messageId: "jsx", node });
    },
  }),
});

new RuleTester().run("no-jsx", noJsx, {
  valid: ["const label: string = 'Pay';"],
  invalid: [{ code: "const button: JSX.Element = <Button />;", errors: [{ messageId: "jsx" }] }],
});
