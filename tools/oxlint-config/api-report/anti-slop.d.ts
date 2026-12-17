import { OxlintConfig, OxlintOverride } from "oxlint";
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
export declare const antiSlop: (options: AntiSlopOptions) => AntiSlopPreset;