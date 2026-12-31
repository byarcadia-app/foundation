// The tie between an offer's prices file and the full price it belongs to: the offer is at least the
// file's `minimumDiscount` under the full price in every territory the two set, both set the same
// territories and `priceLevels`, and each names an in-app purchase of its own. Pure but for reading the full price's file.

import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { shownPath } from "#src/store/script.ts";

import { loadPrices, manualOf, type Prices, requirePrices, type Tie, toCents } from "./prices.ts";

/** The highest price, in cents and not always a whole one, that keeps `minimum` under `full`. */
export function ceilingOf(full: string, minimum: number): number {
  return toCents(full) * (1 - minimum);
}

/** Whether `offer` is at least the share `minimum` under `full`. */
export function keepsDiscount(full: string, offer: string, minimum: number): boolean {
  // A millionth of a cent of slack, so floating point never fails a discount of exactly the minimum.
  return toCents(offer) <= ceilingOf(full, minimum) + 1e-6;
}

/** How far `offer` is under `full`, in percent of `full`, cut to one decimal so it never reads high. */
export function discountOf(full: string, offer: string): string {
  const percent = Math.floor(((toCents(full) - toCents(offer)) * 1000) / toCents(full)) / 10;
  return `${percent.toFixed(1)}%`;
}

/** The share `minimum` as a line names it: `20%`. */
export const percentOf = (minimum: number): string => `${Number((minimum * 100).toFixed(6))}%`;

/** The full price a tied offer belongs to: its prices, its file as a person reads it and the discount. */
export type FullPrice = { prices: Prices; shown: string; minimum: number };

/** The full price of `tie`, its prices read from the file it names under `root`. */
function fullPriceOf(prices: Prices, { file, minimumDiscount }: Tie, root: string): FullPrice {
  return { prices, shown: shownPath(root, resolve(root, file)), minimum: minimumDiscount };
}

/** The full price `tie` names under `root`, or a `Refusal` naming each way its file breaks its shape. */
export function requireFullPrice(tie: Tie, root: string): FullPrice {
  return fullPriceOf(requirePrices(resolve(root, tie.file), root), tie, root);
}

/** The line of an offer price that is too near its full price. */
export function breachLine(
  territory: string,
  { full, offer, minimum }: { full: string; offer: string; minimum: number },
): string {
  return `${territory} — ${offer} is ${discountOf(full, offer)} under ${full}, less than ${percentOf(minimum)}`;
}

/** Each way the offer breaks its tie, a line per territory, the two files' prices by hand compared. */
export function breachesOf(full: FullPrice, offer: { prices: Prices; shown: string }): string[] {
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
      return [breachLine(territory, { full: fullPrice, offer: offerPrice, minimum: full.minimum })];
    });
}

/** Each way the two files of a tie disagree outside their prices: the rule's numbers and the purchases. */
function mismatchesOf(full: FullPrice, offer: { prices: Prices; shown: string }): string[] {
  const findings: string[] = [];
  if (!isDeepStrictEqual(offer.prices.priceLevels, full.prices.priceLevels)) {
    findings.push(`${offer.shown} · priceLevels — differs from that of ${full.shown}`);
  }
  for (const { prices, shown } of [full, offer]) {
    if (prices.inAppPurchase === undefined) {
      findings.push(`${shown} · inAppPurchase — is missing, and each file of a tie names one`);
    }
  }
  const { inAppPurchase } = offer.prices;
  if (inAppPurchase !== undefined && inAppPurchase === full.prices.inAppPurchase) {
    findings.push(
      `${offer.shown} · inAppPurchase — ${inAppPurchase} is that of ${full.shown} too, and each needs its own`,
    );
  }
  return findings;
}

/**
 * The findings of the tie the prices in `shown` name, none without one: each mismatch and breach, or
 * each way the full price's file breaks its shape.
 */
export function tieFindings(prices: Prices, shown: string, root: string): string[] {
  if (prices.fullPrice === undefined) {
    return [];
  }
  const loaded = loadPrices(resolve(root, prices.fullPrice.file), root);
  if ("findings" in loaded) {
    return loaded.findings;
  }
  const full = fullPriceOf(loaded.prices, prices.fullPrice, root);
  const offer = { prices, shown };
  return [
    ...mismatchesOf(full, offer),
    ...breachesOf(full, offer).map((breach) => `${shown} · ${breach}`),
  ];
}
