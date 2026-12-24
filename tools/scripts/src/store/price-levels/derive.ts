// The derivation of `bascripts store price-levels`, pure: the prices a rule sets over Apple's equalized
// prices, and how two sets of prices differ.

import { toCents, type Prices } from "#src/store/pricing/prices.ts";
import { Refusal } from "#src/store/script.ts";

import type { Economy, Rule } from "./rule.ts";

/** What the rule sets: each territory's price by hand, and the territories no series covers. */
export type Derived = { territories: Record<string, string>; noData: string[]; discount: number };

/** Where the rule reads a territory's economy and its price points. */
export type Readers = {
  economyAt: (territory: string) => Economy | undefined;
  ladder: (territory: string) => { cents: number; price: string }[];
  /** The rule that prices each territory. */
  rule: Rule;
};

/**
 * The rule of `readers` over Apple's `equalized` prices: the anchor keeps its own price, every territory the rule
 * prices gets the point of its ladder the rule snaps its factor to.
 */
export function derive(
  prices: Prices,
  equalized: Map<string, number>,
  { economyAt, ladder, rule }: Readers,
): Derived {
  const { anchor, windows } = prices.priceLevels;
  const anchorPrice = prices.territories[anchor];
  const anchorEqualized = equalized.get(anchor);
  const anchorLevel = economyAt(anchor)?.level;
  if (anchorPrice === undefined || anchorEqualized === undefined || anchorLevel === undefined) {
    throw new Refusal(
      `the anchor ${anchor} needs its own price, Apple's equalized price and a price level`,
    );
  }
  const discount = toCents(anchorPrice) / anchorEqualized;
  const territories: Record<string, string> = { [anchor]: anchorPrice };
  const noData: string[] = [];
  for (const [territory, cents] of equalized) {
    if (territory === anchor || territory === prices.base.territory) {
      continue;
    }
    const verdict = rule.verdictOf(
      economyAt(territory),
      { level: anchorLevel, discount },
      prices.priceLevels,
    );
    if (verdict.kind === "no-data") {
      noData.push(territory);
    }
    if (verdict.kind !== "priced") {
      continue;
    }
    const points = ladder(territory);
    if (points.length === 0) {
      throw new Refusal(`${territory} lists no paid price point`);
    }
    const ladderCents = points.map((point) => point.cents);
    const target = rule.snap(
      {
        target: cents * verdict.factor,
        style: rule.territoryStyle(cents, ladderCents, cents * verdict.factor),
      },
      ladderCents,
      windows,
    );
    const chosen = points.find((it) => it.cents === target);
    if (chosen === undefined) {
      throw new Error(`snap chose ${target}, which is not a price point of ${territory}`);
    }
    territories[territory] = chosen.price;
  }
  return { territories, noData: noData.toSorted(), discount };
}

/** The lines that say how `next` differs from `current`: `IND — Apple's → 149.00`. */
export function differences(
  current: Record<string, string>,
  next: Record<string, string>,
): string[] {
  const codes = [...new Set([...Object.keys(current), ...Object.keys(next)])].toSorted();
  return codes.flatMap((code) => {
    const [had, wants] = [current[code], next[code]];
    if (had !== undefined && wants !== undefined && toCents(had) === toCents(wants)) {
      return [];
    }
    return [`${code} — ${had ?? "Apple's"} → ${wants ?? "Apple's"}`];
  });
}
