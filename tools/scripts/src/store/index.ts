// The public surface of `@byarcadia-app/scripts/store`: the modules `bascripts store pricing`, `store price-levels` and `store shots-export` are built
// on, for an app that derives its prices itself. The app and the command share one copy of them, so they cannot drift.

export { appIdOf } from "./app.ts";
export { ASC_VERSION, AscError, ascWith, spawnAsc } from "./asc.ts";
export type { Asc, Exit, Runner } from "./asc.ts";
export { allowSlowPages, pointAt, readEqualized, readLadder } from "./pricing/schedule.ts";
export type { Point, Priced } from "./pricing/schedule.ts";
export { Refusal, repositoryRoot, runScript, shownPath } from "./script.ts";
export {
  pricesSchema,
  PRICES,
  loadPrices,
  requirePrices,
  toCents,
  writePrices,
} from "./pricing/prices.ts";
export type { Prices } from "./pricing/prices.ts";
export {
  DUO_DIR,
  DUO_SIZE,
  pngProblems,
  SHOT_SIZE,
  sha256Of,
  UNIVERSAL,
  UNIVERSAL_SIZE,
} from "./shots/rules.ts";
export type { Size } from "./shots/rules.ts";
export {
  economiesOf,
  economyOf,
  INCOMES,
  LEVELS,
  parseCsv,
  readEconomies,
  valuesOf,
} from "./price-levels/owid.ts";
export { derive, differences } from "./price-levels/derive.ts";
export type { Derived, Readers } from "./price-levels/derive.ts";
export { loadRule, RULE } from "./price-levels/rule.ts";
export type { Economy, Rule, RuleNumbers, Style, Verdict } from "./price-levels/rule.ts";
export {
  boardDrift,
  canvasPathOf,
  loadsGoogleFonts,
  loadsStaticFonts,
  parseManifest,
  previewWidthOf,
  shotFiles,
  sizeOf,
} from "./shots-export/rules.ts";
export type { Manifest } from "./shots-export/rules.ts";
