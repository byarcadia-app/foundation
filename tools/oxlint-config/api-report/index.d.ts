/** A level oxlint takes for a rule, a category or an option. */
type Level = "off" | "warn" | "error";
/** A plugin built into oxlint that the preset turns on. */
type Plugin = "react" | "typescript" | "unicorn" | "import" | "jsx-a11y" | "oxc";
/**
 * The settings of `preset.json`, typed so that `extends` in `oxlint.config.ts` and in Vite+'s
 * `lint` takes them with no cast.
 */
interface OxlintPreset {
  plugins: Plugin[];
  categories: {
    correctness: Level;
    suspicious: Level;
  };
  options: {
    reportUnusedDisableDirectives: Level;
  };
  rules: Record<string, Level>;
}
declare const oxlintConfig: OxlintPreset;
export { oxlintConfig as default };