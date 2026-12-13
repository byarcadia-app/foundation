// The public surface of `@byarcadia-app/scripts/store`: the modules `bascripts store pricing` is built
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
