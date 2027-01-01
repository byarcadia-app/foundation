import type { OxlintConfig, OxlintOverride } from "oxlint";

export type AntiSlopOptions = {
  /** The one file that opens the database, such as `src/db/client.ts`. */
  readonly databaseOwner: string;
  /** Files that run before any theme exists, or outside the app, where a raw color is legal. */
  readonly rawColorOff: readonly string[];
};

/** The plugin, the rules and the override a Consumer App spreads into its config. */
export type AntiSlopPreset = {
  readonly jsPlugins: string[];
  readonly rules: NonNullable<OxlintConfig["rules"]>;
  readonly overrides: OxlintOverride[];
};

/**
 * The anti-slop block every Consumer App shares: the plugin and its rules at `error`. The app passes
 * the two things that differ, the owner of the database and the files that may use a raw color.
 */
export const antiSlop = (options: AntiSlopOptions): AntiSlopPreset => ({
  jsPlugins: ["@byarcadia-app/anti-slop"],
  rules: {
    "anti-slop/max-ternary-depth": "error",
    "anti-slop/no-animated-color": "error",
    "anti-slop/no-animation-callback-without-reduce-motion": "error",
    "anti-slop/no-async-transaction-callback": "error",
    "anti-slop/no-card-spacing-class": "error",
    "anti-slop/no-chained-type-assertions": "error",
    "anti-slop/no-collapsed-list-group-content": "error",
    "anti-slop/no-component-as-navigator-function": "error",
    "anti-slop/no-database-open-outside-client": ["error", { owner: options.databaseOwner }],
    "anti-slop/no-dynamic-class-name": "error",
    "anti-slop/no-dynamic-process-env": "error",
    "anti-slop/no-glass-view-outside-icon-button": "error",
    "anti-slop/no-hardcoded-jsx-text": "error",
    "anti-slop/no-inline-focus-effect-callback": "error",
    "anti-slop/no-module-mocking": "error",
    "anti-slop/no-object-parameters": "error",
    "anti-slop/no-padding-in-class-and-style": "error",
    "anti-slop/no-pressable-around-chip": "error",
    "anti-slop/no-raw-color": "error",
    "anti-slop/no-reduce-accumulator-copy": "error",
    "anti-slop/no-reflect-apply": "error",
    "anti-slop/no-reflect-get": "error",
    "anti-slop/no-runtime-typeof": ["error", { allowInTypeGuards: true }],
    "anti-slop/no-shared-value-property-access": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop/no-unknown-returns": "error",
    "anti-slop/no-unknown-type-aliases": "error",
    "anti-slop/no-unsafe-dictionary-type": "error",
    "anti-slop/no-use-translation-return-type": "error",
    "anti-slop/no-widen-then-assert": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "error",
  },
  overrides:
    options.rawColorOff.length === 0
      ? []
      : [{ files: [...options.rawColorOff], rules: { "anti-slop/no-raw-color": "off" } }],
});
