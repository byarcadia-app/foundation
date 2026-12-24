// The tie between an offer's prices file and the full price it belongs to: the offer is at least the
// file's `minimumDiscount` under the full price in every territory the two set, and both set the same
// territories. Pure but for reading the full price's file.

import { resolve } from "node:path";

import { shownPath } from "#src/store/script.ts";

import { loadPrices, manualOf, type Prices, requirePrices, type Tie, toCents } from "./prices.ts";

/** A share as whole hundredths of a percent, so a discount of exactly the minimum holds. */
const basisPoints = (share: number): number => Math.round(share * 10_000);

/** The highest price, in cents and not always a whole one, that keeps `minimum` under `full`. */
export function ceilingOf(full: string, minimum: number): number {
  return (toCents(full) * (10_000 - basisPoints(minimum))) / 10_000;
}

/** Whether `offer` is at least the share `minimum` under `full`. */
export function keepsDiscount(full: string, offer: string, minimum: number): boolean {
  return toCents(offer) <= ceilingOf(full, minimum);
}

/** How far `offer` is under `full`, in percent of `full`, cut to one decimal so it never reads high. */
export function discountOf(full: string, offer: string): string {
  const percent = Math.floor(((toCents(full) - toCents(offer)) * 1000) / toCents(full)) / 10;
  return `${percent.toFixed(1)}%`;
}

/** The share `minimum` as a line names it: `20%`. */
export const percentOf = (minimum: number): string => `${basisPoints(minimum) / 100}%`;

/** The full price a tied offer belongs to: its prices, its file as a person reads it and the discount. */
export type FullPrice = { prices: Prices; shown: string; minimum: number };

/** The full price `tie` names under `root`, or a `Refusal` naming each way its file breaks its shape. */
export function requireFullPrice({ file, minimumDiscount }: Tie, root: string): FullPrice {
  const path = resolve(root, file);
  return {
    prices: requirePrices(path, root),
    shown: shownPath(root, path),
    minimum: minimumDiscount,
  };
}

/** Each way the offer breaks its tie, a line per territory, the two files' prices by hand compared. */
function breachesOf(full: FullPrice, offer: { prices: Prices; shown: string }): string[] {
  const [fullPrices, offerPrices] = [manualOf(full.prices), manualOf(offer.prices)];
  return [...new Set([...fullPrices.keys(), ...offerPrices.keys()])]
    .toSorted()
    .flatMap((territory) => {
      const [fullPrice, offerPrice] = [fullPrices.get(territory), offerPrices.get(territory)];
      if (fullPrice === undefined || offerPrice === undefined) {
        const only = fullPrice === undefined ? offer.shown : full.shown;
        return [`${territory} — only ${only} sets it`];
      }
      if (keepsDiscount(fullPrice, offerPrice, full.minimum)) {
        return [];
      }
      return [
        `${territory} — ${offerPrice} is ${discountOf(fullPrice, offerPrice)} under ${fullPrice}, less than ${percentOf(full.minimum)}`,
      ];
    });
}

/**
 * The findings of the tie the prices in `shown` name, none without one: each breach, or each way the
 * full price's file breaks its shape.
 */
export function tieFindings(prices: Prices, shown: string, root: string): string[] {
  if (prices.fullPrice === undefined) {
    return [];
  }
  const { file, minimumDiscount } = prices.fullPrice;
  const loaded = loadPrices(resolve(root, file), root);
  if ("findings" in loaded) {
    return loaded.findings;
  }
  const full = {
    prices: loaded.prices,
    shown: shownPath(root, resolve(root, file)),
    minimum: minimumDiscount,
  };
  return breachesOf(full, { prices, shown }).map((breach) => `${shown} · ${breach}`);
}
