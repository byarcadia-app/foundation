import { RuleTester } from "oxlint/plugins-dev";

import { noReferenceImportRule } from "./no-reference-import.ts";

const errors = [{ messageId: "referenceImport" }];

new RuleTester().run("no-reference-import", noReferenceImportRule, {
  valid: [
    { name: "an alias import", code: 'import { Paywall } from "@/modules/paywall";' },
    { name: "a folder that only shares the word", code: 'import { x } from "./references";' },
    {
      name: "a folder whose name ends in the word",
      code: 'import { usePreferences } from "./preferences/store";',
    },
    {
      name: "an alias into such a folder",
      code: 'import { usePreferences } from "@/features/preferences/hooks";',
    },
    { name: "a re-export from the app", code: 'export { Paywall } from "@/modules/paywall";' },
    { name: "an export of a local", code: "const x = 1; export { x };" },
  ],
  invalid: [
    {
      name: "a relative path into a clone",
      code: 'import { Paywall } from "../../references/other-app/src/paywall";',
      errors,
    },
    { name: "a side-effect import", code: 'import "../references/other-app/polyfills";', errors },
    {
      name: "a path from the root",
      code: 'import { x } from "references/other-app/src/x";',
      errors,
    },
    { name: "a require", code: 'const db = require("../references/other-app/src/db");', errors },
    {
      name: "a dynamic import",
      code: 'const db = await import("../references/other-app/src/db");',
      errors,
    },
    {
      name: "a re-export",
      code: 'export { Paywall } from "../references/other-app/src/paywall";',
      errors,
    },
    {
      name: "a re-export of everything",
      code: 'export * from "../../references/lib/src";',
      errors,
    },
  ],
});
