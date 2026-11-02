import preset from "#preset.json" with { type: "json" };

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
  categories: { correctness: Level; suspicious: Level };
  options: { reportUnusedDisableDirectives: Level };
  rules: Record<string, Level>;
}

const levels: readonly Level[] = ["off", "warn", "error"];
const plugins: readonly Plugin[] = ["react", "typescript", "unicorn", "import", "jsx-a11y", "oxc"];

// JSON types each value as a `string`, which oxlint's types refuse, so each one is narrowed here.
function narrow<T extends string>(allowed: readonly T[], value: string, setting: string): T {
  const found = allowed.find((candidate) => candidate === value);
  if (found === undefined) {
    throw new Error(
      `preset.json sets ${setting} to "${value}", which the typed entry does not take`,
    );
  }

  return found;
}

const oxlintConfig: OxlintPreset = {
  plugins: preset.plugins.map((name, index) => narrow(plugins, name, `plugins[${index}]`)),
  categories: {
    correctness: narrow(levels, preset.categories.correctness, "categories.correctness"),
    suspicious: narrow(levels, preset.categories.suspicious, "categories.suspicious"),
  },
  options: {
    reportUnusedDisableDirectives: narrow(
      levels,
      preset.options.reportUnusedDisableDirectives,
      "options.reportUnusedDisableDirectives",
    ),
  },
  rules: Object.fromEntries(
    Object.entries(preset.rules).map(([rule, value]) => [
      rule,
      narrow(levels, value, `rules.${rule}`),
    ]),
  ),
};

export default oxlintConfig;
