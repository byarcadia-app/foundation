// What `bascripts store price-levels` does to the rule's prices of an offer tied to its full price,
// pure: the offer sets the territories the full price sets, and each one too near the full price is
// lowered. The prices set by hand, the anchor's and the base territory's, never move.

import { manualOf, type Prices } from "#src/store/pricing/prices.ts";
import type { Point } from "#src/store/pricing/schedule.ts";
import { ceilingOf, type FullPrice, keepsDiscount, percentOf } from "#src/store/pricing/tie.ts";
import { Refusal } from "#src/store/script.ts";

import type { Rule } from "./rule.ts";

/** Where lowering a price reads a territory's price points and snaps one. */
export type HoldReaders = {
  /** Apple's equalized price of the offer in each territory, in cents. */
  equalized: Map<string, number>;
  ladder: (territory: string) => Point[];
  rule: Rule;
};

/** A price the tie lowered, from the rule's or Apple's to a price point under the full price. */
export type Lowered = { territory: string; from: string; to: string; full: string };

/** A price set by hand that is too near its full price, which only the owner changes. */
export type TooNear = { territory: string; price: string; full: string };

/**
 * The offer's territories under the tie, what was lowered, what the rule priced but the full price
 * leaves to Apple, and the prices by hand that still break the discount.
 */
export type Held = {
  territories: Record<string, string>;
  lowered: Lowered[];
  leftToApple: string[];
  tooNear: TooNear[];
};

/** Apple's equalized price of the offer in `territory`, as its price point there writes it. */
function applePrice(territory: string, { equalized, ladder }: HoldReaders): string {
  const cents = equalized.get(territory);
  const point = ladder(territory).find((it) => it.cents === cents);
  if (point === undefined) {
    throw new Refusal(`${territory} has no price point at Apple's equalized price`);
  }
  return point.price;
}

/** The price point, under the discount's ceiling, that the rule snaps the ceiling to. */
function loweredPrice(
  territory: string,
  fullPrice: string,
  { prices, minimum, equalized, ladder, rule }: HoldReaders & { prices: Prices; minimum: number },
): string {
  const points = ladder(territory).filter(({ price }) => keepsDiscount(fullPrice, price, minimum));
  if (points.length === 0) {
    throw new Refusal(
      `${territory} lists no price point ${percentOf(minimum)} under ${fullPrice}; change the full price`,
    );
  }
  const cents = points.map((point) => point.cents);
  const target = ceilingOf(fullPrice, minimum);
  const snapped = rule.snap(
    { target, style: rule.territoryStyle(equalized.get(territory) ?? target, cents, target) },
    cents,
    prices.priceLevels.windows,
  );
  const point = points.find((it) => it.cents === snapped);
  if (point === undefined) {
    throw new Error(`snap chose ${snapped}, which is not a price point of ${territory}`);
  }
  return point.price;
}

/** `derived`, the rule's prices of the offer, held to the full price's territories and discount. */
export function holdDiscount(
  { prices, derived }: { prices: Prices; derived: Record<string, string> },
  { prices: fullPrices, minimum }: FullPrice,
  readers: HoldReaders,
): Held {
  const full = manualOf(fullPrices);
  const { anchor } = prices.priceLevels;
  const byHand = [prices.base.territory, anchor];
  // The anchor's price is set by hand: `derive` keeps the file's, and so does this.
  const territories: Record<string, string> = Object.fromEntries(
    Object.entries(derived).filter(([territory]) => territory === anchor),
  );
  const lowered: Lowered[] = [];
  for (const [territory, fullPrice] of full) {
    if (byHand.includes(territory)) {
      continue;
    }
    const from = derived[territory] ?? applePrice(territory, readers);
    if (keepsDiscount(fullPrice, from, minimum)) {
      territories[territory] = from;
      continue;
    }
    const to = loweredPrice(territory, fullPrice, { ...readers, prices, minimum });
    territories[territory] = to;
    lowered.push({ territory, from, to, full: fullPrice });
  }
  const offer = manualOf({ ...prices, territories });
  return {
    territories,
    lowered: lowered.toSorted((a, b) => a.territory.localeCompare(b.territory)),
    leftToApple: Object.keys(derived)
      .filter((territory) => territory !== anchor && !full.has(territory))
      .toSorted(),
    tooNear: byHand.flatMap((territory) => {
      const [price, fullPrice] = [offer.get(territory), full.get(territory)];
      return price === undefined ||
        fullPrice === undefined ||
        keepsDiscount(fullPrice, price, minimum)
        ? []
        : [{ territory, price, full: fullPrice }];
    }),
  };
}
