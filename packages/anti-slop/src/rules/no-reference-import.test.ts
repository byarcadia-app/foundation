import { RuleTester } from "oxlint/plugins-dev";

import { noReferenceImportRule } from "./no-reference-import.ts";

const errors = [{ messageId: "referenceImport" }];

new RuleTester().run("no-reference-import", noReferenceImportRule, {
  valid: [
    { name: "an alias import", code: 'import { Paywall } from "@/modules/paywall";' },
    { name: "a folder that only shares the word", code: 'import { x } from "./references";' },
  ],
  invalid: [
    {
      name: "a relative path into a clone",
      code: 'import { Paywall } from "../../references/other-app/src/paywall";',
      errors,
    },
    { name: "a side-effect import", code: 'import "../references/other-app/polyfills";', errors },
    { name: "a require", code: 'const db = require("../references/other-app/src/db");', errors },
    {
      name: "a dynamic import",
      code: 'const db = await import("../references/other-app/src/db");',
      errors,
    },
  ],
});
