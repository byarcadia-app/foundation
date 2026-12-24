import { a as Runner, i as Exit, n as Asc, o as ascWith, r as AscError, s as spawnAsc, t as ASC_VERSION } from "./asc-DTMyN1mR.js";
import * as z from "zod/mini";
/** The app's App Store Connect id: `app` when given, else `eas.json`'s `submit.production.ios.ascAppId` under `root`. */
export declare function appIdOf(app: string | undefined, root: string): string;
export declare const PRICES = "store/pricing/prices.json";
/** The full price an offer's file is tied to: its prices file, from the app's root, and the share the offer is at least under it. */
type Tie = {
  file: string;
  minimumDiscount: number;
};
/** `prices.json` as it parses: the base price, the price-level rule's numbers and the prices by hand. */
type Prices = {
  /** The in-app purchase the prices are for, by its App Store Connect id; the app's when absent. */
  inAppPurchase?: string | undefined;
  /** The full price these prices are an offer under. */
  fullPrice?: Tie | undefined;
  base: {
    territory: string;
    price: string;
  };
  priceLevels: {
    anchor: string;
    floor: number;
    keepAbove: number;
    windows: number[];
    years: {
      level: number;
      income: number;
    };
  };
  territories: Record<string, string>;
};
/** The shape of `prices.json`, its territory codes and their alphabetical order included. */
export declare const pricesSchema: z.ZodMiniType<Prices>;
/** The file's prices, or each way it breaks its shape: `prices.json · territories.POL — …`. */
export declare function loadPrices(path: string, root: string): {
  prices: Prices;
} | {
  findings: string[];
};
/** The file's prices, or a `Refusal` naming each finding. */
export declare function requirePrices(path: string, root: string): Prices;
/** `prices` written to `path` with its territories in the alphabetical order `loadPrices` holds the file to. */
export declare function writePrices(path: string, prices: Prices): void;
/** `amount`, a decimal price such as `19.99`, as a whole number of cents. */
export declare const toCents: (amount: string) => number;
/** One price point: its id and the price a customer pays, in cents. */
type Point = {
  id: string;
  cents: number;
  price: string;
};
/**
 * What a schedule prices, by its App Store Connect id: the app, or an in-app purchase such as the
 * Non-Consumable lifetime licence of a free app.
 */
type Priced = {
  app: string;
} | {
  inAppPurchase: string;
};
/** Gives each `asc` request 120 s unless `ASC_TIMEOUT` says otherwise: a page of price points can take longer than asc's default. */
export declare function allowSlowPages(env?: Record<string, string | undefined>): void;
/** A territory's price points, cheapest first. */
export declare function readLadder(asc: Asc, priced: Priced, territory: string): Point[];
/** The price point of `price` in `territory`'s ladder, or the run ends. */
export declare function pointAt(ladder: Point[], territory: string, price: string): Point;
/**
 * Apple's equalized price of `point` in every other territory, in cents, by territory. `priced`
 * names whose price point it is: the app's when absent.
 */
export declare function readEqualized(asc: Asc, point: Point, priced?: Priced): Map<string, number>;
/** Why the run ends before what it was asked to do; the entry point prints it and exits 1. */
export declare class Refusal extends Error {}
/**
 * Runs `main` as the script `name` and gives the exit code for `process.exitCode`: a `Refusal` or
 * an `AscError` is printed as the script's line and is 1; any other error is a bug, and is thrown
 * with its stack.
 */
export declare function runScript(name: string, main: () => Promise<void>): Promise<0 | 1>;
/** `path` relative to the repo at `root` when it is inside it, as a person reads it. */
export declare function shownPath(root: string, path: string): string;
/**
 * The git top level of `cwd`, the root of the Consumer App whose `store/` a command reads, or a
 * refusal when `cwd` is in no repository.
 */
export declare function repositoryRoot(cwd: string): string;
type Size = {
  readonly width: number;
  readonly height: number;
};
/** App Store Connect's 6.9" iPhone size, which it scales down to the smaller iPhones. */
export declare const SHOT_SIZE: Size;
/** The iPhone Duo inner display, portrait: no other size scales into it. */
export declare const DUO_SIZE: Size;
/** The iPhone Duo inner display, landscape: the size an unfolded Duo runs an app in. */
export declare const DUO_LANDSCAPE_SIZE: Size;
/** The universal creative asset: one image for the product page header and the search results. */
export declare const UNIVERSAL_SIZE: Size;
/** A locale's folder of iPhone Duo screenshots, beside its 6.9" ones. */
export declare const DUO_DIR = "duo";
/** A locale's universal creative asset, beside its 6.9" screenshots. */
export declare const UNIVERSAL = "universal.png";
export declare const sha256Of: (bytes: Uint8Array) => string;
/**
 * What keeps `bytes` from being a Store shot App Store Connect takes at `size`: not a PNG, another
 * size, not 8-bit RGB, or a transparency chunk. Empty when it is one.
 */
export declare function pngProblems(bytes: Uint8Array, size?: Size): string[];
/** The rule's numbers, as `store/pricing/prices.json` holds them. */
type RuleNumbers = {
  /** The territory every price level is read against, priced by hand: `POL`. */
  anchor: string;
  /** The lowest factor the rule sets. */
  floor: number;
  /** A factor at or above it is left to Apple. */
  keepAbove: number;
  /** The distances, as a share of the target, searched in order for a plain price point. */
  windows: number[];
};
/** What the World Bank says of one territory: its price level against the US and whether it is high income. */
type Economy = {
  level: number;
  highIncome: boolean;
};
/** Why a territory keeps Apple's price, or the factor the rule sets it at. */
type Verdict = {
  kind: "priced";
  factor: number;
} | {
  kind: "high-income";
} | {
  kind: "near-apple";
  factor: number;
} | {
  kind: "no-data";
};
/** How Apple writes prices in a territory: the power of ten they are whole in, in cents, and their last digit there. */
type Style = {
  unit: number;
  ending: number;
};
/** A price-level rule: which territories are priced and at what factor, and the price point a target snaps to. */
type Rule = {
  /** The verdict for one territory; `economy` undefined when a World Bank series lacks it. */
  verdictOf: (economy: Economy | undefined, anchor: {
    level: number;
    discount: number;
  }, numbers: Pick<RuleNumbers, "floor" | "keepAbove">) => Verdict;
  /** How a territory writes prices near `target`. */
  territoryStyle: (equalized: number, ladder: number[], target: number) => Style;
  /** The price point, in cents, `target` snaps to in `ladder`. */
  snap: (point: {
    target: number;
    style: Style;
  }, ladder: number[], windows: number[]) => number;
};
/** Where an app keeps a rule of its own, below its root. */
export declare const RULE = "scripts/store/pricing/rule.ts";
/** The rule the module at `path` exports, each result parsed as the command reads it, or a refusal naming what is wrong. */
export declare function loadRule(path: string, root: string): Promise<Rule>;
/** `PA.NUS.PPPC.RF`: the price level ratio of the PPP conversion factor to the market rate, US = 1. */
export declare const LEVELS: {
  url: string;
  column: string;
};
/** The World Bank's income classification. */
export declare const INCOMES: {
  url: string;
  column: string;
};
/** The fields of each line of `text`; a field in quotes may hold commas and doubled quotes. */
export declare function parseCsv(text: string): string[][];
/** Each code's value in `column` for exactly `year`, through `schema`; a code with an empty cell that year is left out. */
export declare function valuesOf<T>(rows: string[][], { column, year }: {
  column: string;
  year: number;
}, schema: z.ZodMiniType<T>): Map<string, T>;
/** The economies of every code both series hold, by Our World in Data's code. */
export declare function economiesOf(levels: Map<string, number>, incomes: Map<string, string>): Map<string, Economy>;
/** The economy of an App Store territory, or undefined when a series lacks it. */
export declare function economyOf(economies: Map<string, Economy>, territory: string): Economy | undefined;
/** The economies of the pinned editions, read from Our World in Data. */
export declare function readEconomies(years: {
  level: number;
  income: number;
}): Promise<Map<string, Economy>>;
/** What the rule sets: each territory's price by hand, and the territories no series covers. */
type Derived = {
  territories: Record<string, string>;
  noData: string[];
  discount: number;
};
/** Where the rule reads a territory's economy and its price points. */
type Readers = {
  economyAt: (territory: string) => Economy | undefined;
  ladder: (territory: string) => {
    cents: number;
    price: string;
  }[];
  /** The rule that prices each territory. */
  rule: Rule;
};
/**
 * The rule of `readers` over Apple's `equalized` prices: the anchor keeps its own price, every territory the rule
 * prices gets the point of its ladder the rule snaps its factor to.
 */
export declare function derive(prices: Prices, equalized: Map<string, number>, { economyAt, ladder, rule }: Readers): Derived;
/** The lines that say how `next` differs from `current`: `IND — Apple's → 149.00`. */
export declare function differences(current: Record<string, string>, next: Record<string, string>): string[];
/**
 * The size of a Store shot by its path below its locale's folder. A Duo shot is landscape when the
 * Board draws it `drawn` px wide and tall as the landscape size, portrait otherwise.
 */
export declare function sizeOf(path: string, drawn?: Size): Size;
/** The Canvas's file of a Board: `boards/` holds the files below `project/` (docs/design/README.md). */
export declare const canvasPathOf: (boardPath: string) => string;
/** The `sha256` of each file the Canvas's `list_files` reply names, by its path on the Canvas. */
type Manifest = ReadonlyMap<string, string>;
/** The Canvas's `list_files` reply as saved in the cache; null when it is not one. */
export declare function parseManifest(text: string): Manifest | null;
/** One line per Board whose bytes are not the Canvas's, as the manifest lists them. */
export declare function boardDrift(manifest: Manifest, boards: readonly {
  path: string;
  sha256: string;
}[]): string[];
/** The width of a Board's `$preview`, which the Canvas lays it out at; null when it names none. */
export declare function previewWidthOf(board: string): number | null;
/**
 * True when a Board loads a Google Fonts stylesheet. A Board drawn in system fonts loads none, and
 * then no web font has to load before its shots are taken.
 */
export declare const loadsGoogleFonts: (board: string) => boolean;
/**
 * True when a Google Fonts stylesheet loads only the family's static files. The API at times names a
 * kit built on request, `/l/font?kit=…`, in their place: its advances differ by a fraction of a
 * pixel, which moves every glyph of the family on the pixel grid.
 */
export declare function loadsStaticFonts(css: string): boolean;
/**
 * The PNG paths under the Store shot folder for the Board's `data-shot` ids, or the problems: an id
 * of another shape, one twice, a locale the Listing lacks or has alone, or a locale whose shots are
 * not those of the Listing's first locale.
 */
export declare function shotFiles(ids: readonly string[], locales: readonly string[]): {
  files: string[];
} | {
  problems: string[];
};
export { ASC_VERSION, type Asc, AscError, type Derived, type Economy, type Exit, type Manifest, type Point, type Priced, type Prices, type Readers, type Rule, type RuleNumbers, type Runner, type Size, type Style, type Verdict, ascWith, spawnAsc };