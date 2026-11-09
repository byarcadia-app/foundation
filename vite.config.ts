import oxlintConfig from "@byarcadia-app/oxlint-config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  // `.gitignore` already keeps out `node_modules`, `dist` and the clones.
  fmt: {
    bracketSameLine: true,
    sortImports: true,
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
    // The preset every Consumer App extends. The rest is Foundation's own: its JS plugins, the
    // type-aware run, its ignores, rules and overrides.
    extends: [oxlintConfig],
    // The build's declarations, kept as it emits them; the source they come from is linted.
    ignorePatterns: ["packages/*/api-report", "tools/*/api-report"],
    jsPlugins: [
      // The plugin's TypeScript source, which Node runs by stripping types: a rule edit reaches lint
      // with no build.
      "./tools/anti-slop/src/index.ts",
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],

    options: {
      // `pnpm check` and the pre-commit hook both run the type-aware rules.
      typeAware: true,
      // Replaces `tsc`: each file is checked with the tsconfig that includes it.
      typeCheck: true,
    },

    // Lists only a rule the preset leaves at another level. A Vite+ bump whose oxlint adds a noisy
    // rule to the preset's categories steps that rule to `warn` here.
    rules: {
      // The preset turns these off for Consumer Apps, which cast under anti-slop's safety comment and
      // import a stylesheet for its side effects. Foundation's code needs neither outside the
      // overrides below, so both stay on.
      "typescript/no-unsafe-type-assertion": "error",
      "import/no-unassigned-import": "error",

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
      // Foundation has no file at the default owner, so the rule reports every opener it finds: a
      // Package never opens the app's connection (ADR 0010).
      "anti-slop/no-database-open-outside-client": "error",
      "anti-slop/no-dynamic-class-name": "error",
      "anti-slop/no-dynamic-process-env": "error",
      "anti-slop/no-glass-view-outside-icon-button": "error",
      "anti-slop/no-hardcoded-jsx-text": "error",
      "anti-slop/no-inline-focus-effect-callback": "error",
      "anti-slop/no-padding-in-class-and-style": "error",
      "anti-slop/no-pressable-around-chip": "error",
      "anti-slop/no-shared-value-property-access": "error",
      "anti-slop/no-use-translation-return-type": "error",

      // The bans oxlint's own rules express. Text between JSX tags is `react/jsx-no-literals`;
      // `anti-slop/no-hardcoded-jsx-text` above takes the strings written in braces.
      "react/jsx-no-literals": "error",
      "no-restricted-properties": [
        "error",
        {
          object: "StyleSheet",
          property: "create",
          message:
            "Styling is Uniwind `className` with semantic tokens. A `StyleSheet.create` block carries no token, variant or color scheme, and it hides the node's styling from anyone reading its class. Keep the `style` prop for what a class cannot express; `StyleSheet.absoluteFill` and `StyleSheet.hairlineWidth` stay legal.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "heroui-native",
              importNames: ["Button"],
              message:
                "Import `Button` from `@byarcadia-app/ui` instead. It is HeroUI's own `Button`, its props untouched, with the light haptic every filled button plays on a press; HeroUI's stays silent while every other button taps. An icon-only button is `ui`'s `IconButton`, which plays its own.",
            },
            {
              name: "react-native-reanimated",
              importNames: ["runOnJS"],
              message:
                "`runOnJS` is Reanimated's superseded scheduling API. Use `scheduleOnRN` from `react-native-worklets` instead. Guides and agent skills teach `runOnJS`; translate such code rather than copy it.",
            },
            {
              name: "react-native-reanimated",
              importNames: ["runOnUI"],
              message:
                "`runOnUI` is Reanimated's superseded scheduling API. Use `scheduleOnUI` from `react-native-worklets` instead. Guides and agent skills teach `runOnUI`; translate such code rather than copy it.",
            },
          ],
          patterns: [
            {
              group: ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"],
              importNames: ["useLiveQuery"],
              message:
                "Reactivity here is TanStack Query over Drizzle, not drizzle's `useLiveQuery`. Two reactivity systems over one database keep two caches that disagree, and a screen shows whichever one it happens to read. Read through the app's query hooks instead.",
            },
            {
              regex: "(^|/)references/",
              message:
                "`references/` holds repositories cloned for reading: nothing there is built, linted, type-checked or shipped, and the next sync moves that code without a diff in this repository. Write what you need again here.",
            },
          ],
        },
      ],
    },

    overrides: [
      {
        // Package and Tool configs extend the shared root base, which no `imports` alias reaches.
        files: ["packages/*/*.config.ts", "tools/*/*.config.ts", "templates/*/*.config.ts"],
        rules: {
          "import/no-relative-parent-imports": "off",
        },
      },
      {
        // These two wrap HeroUI's `Button` into the one the rule sends everyone else to.
        files: ["packages/ui/src/button.tsx", "packages/ui/src/icon-button.tsx"],
        rules: {
          "no-restricted-imports": "off",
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
        // The fake connection casts the calls Drizzle makes to expo-sqlite's `SQLiteDatabase`: the
        // class's statements carry private fields, so no plain object satisfies it.
        files: ["packages/database/test/fake-connection.ts"],
        rules: {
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
