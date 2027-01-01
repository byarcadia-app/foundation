import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";

import { importBans, propertyBans } from "./bans.ts";

const oxlintConfig: OxlintConfig = defineConfig({
  plugins: ["react", "typescript", "unicorn", "import", "jsx-a11y", "oxc", "vitest"],
  categories: {
    correctness: "error",
    suspicious: "error",
  },
  options: {
    reportUnusedDisableDirectives: "error",
  },
  rules: {
    "typescript/no-explicit-any": "error",
    "typescript/consistent-type-imports": "error",

    "typescript/consistent-type-exports": "error",
    "typescript/dot-notation": "error",
    "typescript/no-deprecated": "error",
    "typescript/no-misused-promises": "error",
    "typescript/no-mixed-enums": "error",
    "typescript/no-unnecessary-condition": "error",
    "typescript/no-unnecessary-qualifier": "error",
    "typescript/only-throw-error": "error",
    "typescript/prefer-find": "error",
    "typescript/prefer-includes": "error",
    "typescript/prefer-optional-chain": "error",
    "typescript/prefer-promise-reject-errors": "error",
    "typescript/prefer-readonly": "error",
    "typescript/prefer-reduce-type-parameter": "error",
    "typescript/prefer-regexp-exec": "error",
    "typescript/prefer-return-this-type": "error",
    "typescript/prefer-string-starts-ends-with": "error",
    "typescript/related-getter-setter-pairs": "error",
    "typescript/restrict-plus-operands": "error",
    "typescript/return-await": "error",
    "typescript/switch-exhaustiveness-check": "error",
    "typescript/use-unknown-in-catch-callback-variable": "error",
    "typescript/consistent-return": "off",
    "typescript/no-unsafe-type-assertion": "off",

    // A value of type `any` reaches no assignment, return, argument, call or member access.
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-member-access": "error",

    // The practice the code already keeps, locked so it stays.
    "typescript/no-non-null-assertion": "error",
    "typescript/ban-ts-comment": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/consistent-indexed-object-style": "error",
    "typescript/no-import-type-side-effects": "error",
    "typescript/consistent-type-definitions": ["error", "type"],
    "unicorn/filename-case": "error",
    "react/rules-of-hooks": "error",
    "react/jsx-no-constructed-context-values": "error",
    "max-params": ["error", { max: 3 }],

    "unicorn/no-array-sort": "off",
    "unicorn/no-array-reverse": "off",

    "react/react-in-jsx-scope": "off",
    "react/self-closing-comp": "error",
    "react/no-deriving-state-in-effects": "error",
    "react/rule-suppression": "error",

    "oxc/no-accumulating-spread": "error",

    // The categories turn on the `vitest` rules; these fit them to how a test is written here.
    // `expect` takes a message as its second argument.
    "vitest/valid-expect": ["error", { maxArgs: 2 }],
    // A test may assert through a helper named `expect…`. The other names are oxlint's defaults.
    "vitest/expect-expect": [
      "error",
      { assertFunctionNames: ["expect*", "expect.*", "assert", "assert.*", "assertType"] },
    ],
    "vitest/require-mock-type-parameters": "off",
    "vitest/no-conditional-expect": "off",

    "import/no-cycle": "error",
    "import/no-duplicates": "error",
    "import/no-unassigned-import": "off",

    "jsx-a11y/anchor-is-valid": "off",
    "jsx-a11y/click-events-have-key-events": "off",
    "jsx-a11y/no-static-element-interactions": "off",

    // `layerOverrides` repeats the import bans in each override, which replaces this entry whole.
    "no-restricted-properties": ["error", ...propertyBans()],
    "no-restricted-imports": ["error", importBans()],
  },
  overrides: [
    {
      // A test builds its subject from matchers and fakes that type as `any`, such as vitest's
      // `expect.any`.
      files: ["**/*.test.ts", "**/*.test.tsx", "**/test/**"],
      rules: {
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        // A test runs in Node, which has `toSorted`. An override replaces the rule whole.
        "no-restricted-properties": ["error", ...propertyBans({ runsInNode: true })],
      },
    },
  ],
});

export default oxlintConfig;

export { importBans, propertyBans };
export type {
  ImportBans,
  ImportBansOptions,
  Pattern,
  PropertyBansOptions,
  RestrictedPath,
  RestrictedProperty,
} from "./bans.ts";
