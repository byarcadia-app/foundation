import oxfmtConfig from "@byarcadia-app/oxfmt-config" with { type: "json" };
import { defineConfig } from "vite-plus";

export default defineConfig({
  // The preset a Consumer App installs, resolved through its `exports`; Foundation keeps only its
  // ignores. `.gitignore` already keeps out `node_modules`, `dist` and the clones.
  fmt: {
    ...oxfmtConfig,
    ignorePatterns: [
      ".agents",
      ".claude",
      "CLAUDE.md",
      // Vendored and kept byte-identical to upstream, so a three-way refresh applies (its UPSTREAM.md).
      "tools/anti-slop/upstream",
      // The declarations the build emits, byte for byte (`pnpm api-report`).
      "packages/*/api-report",
      "tools/*/api-report",
      "pnpm-lock.yaml",
      "skills-lock.json",
    ],
  },
  lint: {
    // The build's declarations, kept as it emits them; the source they come from is linted.
    ignorePatterns: ["packages/*/api-report", "tools/*/api-report"],
    plugins: ["react", "typescript", "unicorn", "import", "oxc"],
    jsPlugins: [
      // The build the release ships, resolved through its `exports` as a Consumer App resolves it.
      // `pnpm install` builds it; a rule edit reaches lint after `pnpm build`.
      "@byarcadia-app/anti-slop",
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
    },
    options: {
      // A dead `oxlint-disable` is a lie about the code. Make it fail.
      reportUnusedDisableDirectives: "error",
      // `pnpm check` and the pre-commit hook both run the type-aware rules.
      typeAware: true,
      // Replaces `tsc`: each file is checked with the tsconfig that includes it.
      typeCheck: true,
    },

    // Lists only a rule its category leaves at another level. The categories cover type-aware
    // rules too, so a rule they already set to `error` stays out.
    rules: {
      "typescript/no-explicit-any": "error",
      // Pairs with `verbatimModuleSyntax`; autofixable.
      "typescript/consistent-type-imports": "error",

      // Type-aware.
      "typescript/consistent-type-exports": "error",
      "typescript/dot-notation": "error",
      // Fires on whatever a dependency deprecates; step to `warn` during a bump if it gets noisy.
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
      // Off: false positives on exhaustive switches and effects with an early return.
      "typescript/consistent-return": "off",

      // Off: the advice (`toSorted`, `toReversed`) is ES2023, which Hermes lacks; `lib` stops at ES2022.
      "unicorn/no-array-sort": "off",
      "unicorn/no-array-reverse": "off",

      // React 19 uses the automatic JSX transform.
      "react/react-in-jsx-scope": "off",
      "react/self-closing-comp": "error",

      "import/no-cycle": "error",
      "import/no-duplicates": "error",
      // Code reaches up through its `imports` map (`#src/…`, `#test/…`), never through `../`.
      "import/no-relative-parent-imports": "error",
      // A `#` specifier resolves only with its extension; siblings carry theirs too, so all match.
      "import/extensions": [
        "error",
        "always",
        {
          ignorePackages: true,
        },
      ],

      // `vitest` and `vite` imports come from Vite+. A Tool that depends on `@oxlint/plugins` or
      // `oxlint`, as anti-slop does, keeps oxlint's own imports.
      "vite-plus/prefer-vite-plus-imports": "error",

      // anti-slop, loaded above. Its rules have no category, so each rule Foundation runs is listed.
      // Pairs with `anti-slop/no-reduce-accumulator-copy`.
      "oxc/no-accumulating-spread": "error",
      "anti-slop/no-chained-type-assertions": "error",
      "anti-slop/no-module-mocking": "error",
      "anti-slop/no-object-parameters": "error",
      "anti-slop/no-reduce-accumulator-copy": "error",
      "anti-slop/no-reflect-apply": "error",
      "anti-slop/no-reflect-get": "error",
      // Foundation parses what crosses a boundary with zod (ADR 0009): a `typeof` goes only in a type
      // predicate, which narrows a value and keeps nothing of it.
      "anti-slop/no-runtime-typeof": ["error", { allowInTypeGuards: true }],
      "anti-slop/no-unknown-parameters": "error",
      "anti-slop/no-unknown-returns": "error",
      "anti-slop/no-unknown-type-aliases": "error",
      "anti-slop/no-unsafe-dictionary-type": "error",
      "anti-slop/no-widen-then-assert": "error",
      "anti-slop/require-safety-comment-for-type-assertion": "error",
      "anti-slop/no-animated-color": "error",
      "anti-slop/no-animation-callback-without-reduce-motion": "error",
      "anti-slop/no-async-transaction-callback": "error",
      "anti-slop/no-card-spacing-class": "error",
      "anti-slop/no-collapsed-list-group-content": "error",
      "anti-slop/no-dynamic-class-name": "error",
      "anti-slop/no-dynamic-process-env": "error",
      "anti-slop/no-hardcoded-jsx-text": "error",
      "anti-slop/no-inline-focus-effect-callback": "error",
      "anti-slop/no-live-query": "error",
      "anti-slop/no-padding-in-class-and-style": "error",
      "anti-slop/no-pressable-around-chip": "error",
      "anti-slop/no-reanimated-run-on": "error",
      "anti-slop/no-reference-import": "error",
      "anti-slop/no-shared-value-property-access": "error",
      "anti-slop/no-stylesheet-create": "error",
      "anti-slop/no-use-translation-return-type": "error",
    },

    overrides: [
      {
        // Package and Tool configs extend the shared root base, which no `imports` alias reaches.
        files: ["packages/*/*.config.ts", "tools/*/*.config.ts"],
        rules: {
          "import/no-relative-parent-imports": "off",
        },
      },
      {
        // `expect(mock.fn)` and `vi.mocked(sdk.fn)` take a method as a value on purpose.
        files: ["**/*.test.ts", "**/*.test.tsx", "packages/*/test/**", "tools/*/test/**"],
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
        // Fixtures build whole SDK objects: the types still require the fields they deprecate. They
        // cast plain values to the SDK's enums: importing the real enums loads the native module, and
        // the SDK does not export VERIFICATION_RESULT.
        files: ["packages/payments/src/testing/fixtures.ts"],
        rules: {
          "typescript/no-deprecated": "off",
          "typescript/no-unsafe-type-assertion": "off",
        },
      },
      {
        // Vendored and byte-identical to upstream (its UPSTREAM.md): only the rules upstream's code breaks
        // are off. Ignoring the directory instead would drop its type check as well.
        files: ["tools/anti-slop/upstream/**"],
        rules: {
          "anti-slop/no-chained-type-assertions": "off",
          "anti-slop/no-runtime-typeof": "off",
          "anti-slop/no-unknown-parameters": "off",
          "anti-slop/no-unsafe-dictionary-type": "off",
          "anti-slop/require-safety-comment-for-type-assertion": "off",
          "import/no-relative-parent-imports": "off",
          "no-underscore-dangle": "off",
          "typescript/no-unnecessary-boolean-literal-compare": "off",
          "typescript/no-unnecessary-condition": "off",
          "typescript/no-unsafe-type-assertion": "off",
          "typescript/prefer-optional-chain": "off",
          "typescript/switch-exhaustiveness-check": "off",
        },
      },
    ],
  },
  test: {
    // One project per Package and per Tool; each one's `vite.config.ts` holds its own test setup.
    projects: ["packages/*", "tools/*"],
  },
  // The pre-commit hook: format, lint and type check on the staged files.
  staged: {
    "*": "vp check --fix --no-error-on-unmatched-pattern",
  },
});
