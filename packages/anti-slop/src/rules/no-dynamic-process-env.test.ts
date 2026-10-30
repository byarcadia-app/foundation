import { RuleTester } from "oxlint/plugins-dev";

import { noDynamicProcessEnvRule } from "./no-dynamic-process-env.ts";

new RuleTester().run("no-dynamic-process-env", noDynamicProcessEnvRule, {
  valid: [
    { name: "a written-out key", code: "const url = process.env.EXPO_PUBLIC_API_URL;" },
    {
      name: "a literal in brackets, which Expo inlines too",
      code: 'const url = process.env["EXPO_PUBLIC_API_URL"];',
    },
  ],
  invalid: [
    {
      name: "a variable key",
      code: "const value = process.env[name];",
      errors: [{ messageId: "dynamicEnvVar" }],
    },
    {
      name: "a template key",
      code: "const value = process.env[`EXPO_PUBLIC_${name}`];",
      errors: [{ messageId: "dynamicEnvVar" }],
    },
    {
      name: "a bracketed process.env with a variable key",
      code: 'const value = process["env"][name];',
      errors: [{ messageId: "dynamicEnvVar" }],
    },
    {
      name: "destructuring",
      code: "const { EXPO_PUBLIC_API_URL } = process.env;",
      errors: [{ messageId: "envDestructuring" }],
    },
  ],
});
