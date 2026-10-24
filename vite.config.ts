import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    printWidth: 100,
    semi: true,
    singleQuote: false,
    trailingComma: "all",
    arrowParens: "always",
    bracketSameLine: true,
    bracketSpacing: true,
    tabWidth: 2,
    useTabs: false,
    insertFinalNewline: true,
    sortImports: {
      groups: [
        "builtin",
        "external",
        ["internal", "subpath"],
        ["parent", "sibling", "index"],
        "style",
        "unknown",
      ],
      newlinesBetween: true,
      order: "asc",
    },
    sortPackageJson: true,
    ignorePatterns: [
      "node_modules",
      "dist",
      ".agents",
      ".claude",
      "CLAUDE.md",
      "pnpm-lock.yaml",
      "skills-lock.json",
      "references/*/",
    ],
  },
  lint: {
    plugins: ["react", "typescript", "unicorn", "import", "oxc"],
    jsPlugins: [
      // From source: lint needs no build first.
      "./packages/anti-slop/src/index.ts",
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],

    // `suspicious` at `error` is a ratchet: a Vite+ bump whose oxlint adds a rule fails the gate
    // instead of printing into a scroll nobody reads. Step it back to `warn` if a bump lands a noisy one.
    categories: {
      correctness: "error",
      suspicious: "error",
      pedantic: "off",
      style: "off",
    },
    options: {
      // A dead `oxlint-disable` is a lie about the code. Make it fail.
      reportUnusedDisableDirectives: "error",
      // `pnpm check` and the pre-commit hook both run the type-aware rules.
      typeAware: true,
      // Replaces `tsc`: each file is checked with the tsconfig that includes it.
      typeCheck: true,
    },

    rules: {
      "typescript/no-explicit-any": "error",
      "no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      // Pairs with `verbatimModuleSyntax`; autofixable.
      "typescript/consistent-type-imports": "error",

      // Type-aware.
      "typescript/await-thenable": "error",
      "typescript/consistent-type-exports": "error",
      "typescript/dot-notation": "error",
      "typescript/no-array-delete": "error",
      "typescript/no-base-to-string": "error",
      // Fires on whatever a dependency deprecates; step to `warn` during a bump if it gets noisy.
      "typescript/no-deprecated": "error",
      "typescript/no-duplicate-type-constituents": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-for-in-array": "error",
      "typescript/no-implied-eval": "error",
      "typescript/no-meaningless-void-operator": "error",
      "typescript/no-misused-promises": "error",
      "typescript/no-misused-spread": "error",
      "typescript/no-mixed-enums": "error",
      "typescript/no-redundant-type-constituents": "error",
      "typescript/no-unnecessary-boolean-literal-compare": "error",
      "typescript/no-unnecessary-condition": "error",
      "typescript/no-unnecessary-qualifier": "error",
      "typescript/no-unnecessary-template-expression": "error",
      "typescript/no-unnecessary-type-arguments": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/no-unnecessary-type-conversion": "error",
      "typescript/no-unnecessary-type-parameters": "error",
      "typescript/no-unsafe-enum-comparison": "error",
      "typescript/no-unsafe-unary-minus": "error",
      "typescript/no-useless-default-assignment": "error",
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
      "typescript/require-array-sort-compare": "error",
      "typescript/restrict-plus-operands": "error",
      "typescript/restrict-template-expressions": "error",
      "typescript/return-await": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/unbound-method": "error",
      "typescript/use-unknown-in-catch-callback-variable": "error",
      // Off: false positives on exhaustive switches and effects with an early return.
      "typescript/consistent-return": "off",

      // Off: the advice (`toSorted`, `toReversed`) is ES2023, which Hermes lacks; `lib` stops at ES2022.
      "unicorn/no-array-sort": "off",
      "unicorn/no-array-reverse": "off",

      // React 19 uses the automatic JSX transform.
      "react/react-in-jsx-scope": "off",
      "react/self-closing-comp": "error",
      // A component defined inside render remounts its subtree on every render.
      "react/no-unstable-nested-components": "error",
      "react-hooks/exhaustive-deps": "error",

      "import/no-cycle": "error",
      "import/no-duplicates": "error",
      "import/no-unassigned-import": "off",
      // A Package reaches up through its `imports` map (`#src/…`, `#test/…`), never through `../`.
      "import/no-relative-parent-imports": "error",
      // A `#` specifier resolves only with its extension; siblings carry theirs too, so all match.
      "import/extensions": [
        "error",
        "always",
        {
          ignorePackages: true,
        },
      ],

      // `vitest` and `vite` imports come from Vite+. A Package that depends on `@oxlint/plugins` or
      // `oxlint`, as anti-slop does, keeps oxlint's own imports.
      "vite-plus/prefer-vite-plus-imports": "error",
    },

    overrides: [
      {
        // Package configs extend the shared root base, which no Package alias reaches.
        files: ["packages/*/*.config.ts"],
        rules: {
          "import/no-relative-parent-imports": "off",
        },
      },
      {
        // `expect(mock.fn)` and `vi.mocked(sdk.fn)` take a method as a value on purpose.
        files: ["**/*.test.ts", "**/*.test.tsx", "packages/*/test/**"],
        rules: {
          "typescript/unbound-method": "off",
        },
      },
      {
        // The guards on SDK data stay although its types rule the case out: dropping one changes what
        // a malformed answer does. `isCurrent` and `isActive` flip in effect cleanups, which narrowing
        // cannot see.
        files: [
          "packages/payments/src/hooks/use-offerings.ts",
          "packages/payments/src/provider/payments-provider.tsx",
        ],
        rules: {
          "typescript/no-unnecessary-condition": "off",
        },
      },
      {
        // Fixtures build whole SDK objects: the types still require the fields they deprecate, and
        // the SDK does not export the VERIFICATION_RESULT enum one fixture casts to.
        files: ["packages/payments/test/fixtures.ts"],
        rules: {
          "typescript/no-deprecated": "off",
          "typescript/no-unsafe-type-assertion": "off",
        },
      },
    ],

    // Generated output, the isolated linker's symlinks, which would lint each Package twice, and the
    // read-only clones.
    ignorePatterns: ["**/node_modules/**", "**/dist/**", "references/*/"],
  },
  test: {
    // One project per Package; each Package's `vite.config.ts` holds its own test setup. The root's
    // scripts are one more.
    projects: ["packages/*", { test: { name: "scripts", include: ["scripts/*.test.ts"] } }],
  },
  // The pre-commit hook: format, lint and type check on the staged files.
  staged: {
    "*": "vp check --fix --no-error-on-unmatched-pattern",
  },
});
