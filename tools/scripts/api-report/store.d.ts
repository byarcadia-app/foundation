import { a as Runner, i as Exit, n as Asc, o as ascWith, r as AscError, s as spawnAsc, t as ASC_VERSION } from "./asc-DTMyN1mR.js";
import * as z from "zod/mini";
/** The app's App Store Connect id: `app` when given, else `eas.json`'s `submit.production.ios.ascAppId` under `root`. */
export declare function appIdOf(app: string | undefined, root: string): string;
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
export declare const PRICES = "store/pricing/prices.json";
/** `prices.json` as it parses: the base price, the price-level rule's numbers and the prices by hand. */
type Prices = {
  /** The in-app purchase the prices are for, by its App Store Connect id; the app's when absent. */
  inAppPurchase?: string | undefined;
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
type Size = {
  readonly width: number;
  readonly height: number;
};
/** App Store Connect's 6.9" iPhone size, which it scales down to the smaller iPhones. */
export declare const SHOT_SIZE: Size;
/** The iPhone Duo inner display: no other size scales into it. */
export declare const DUO_SIZE: Size;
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
export { ASC_VERSION, type Asc, AscError, type Exit, type Point, type Priced, type Prices, type Runner, type Size, ascWith, spawnAsc };