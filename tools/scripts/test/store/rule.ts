// A price-level rule as an app writes it, the module `bascripts store price-levels` imports. The Tool
// holds no rule, so its tests run the command on this one: which territories it prices, the factor on
// Apple's equalized price, and the price point that factor snaps to. Prices are whole cents.

/** The rule's numbers, as `store/pricing/prices.json` holds them. */
export type RuleNumbers = {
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
export type Economy = { level: number; highIncome: boolean };

/** Why a territory keeps Apple's price, or the factor the rule sets it at. */
export type Verdict =
  | { kind: "priced"; factor: number }
  | { kind: "high-income" }
  | { kind: "near-apple"; factor: number }
  | { kind: "no-data" };

/** The share of Apple's price a territory pays: its level against the anchor's, times the anchor's discount, kept in [floor, 1]. */
export function factorOf(
  level: number,
  anchor: { level: number; discount: number },
  floor: number,
): number {
  return Math.min(1, Math.max(floor, (level / anchor.level) * anchor.discount));
}

/** The verdict for one territory; `economy` undefined when a World Bank series lacks it. */
export function verdictOf(
  economy: Economy | undefined,
  anchor: { level: number; discount: number },
  { floor, keepAbove }: Pick<RuleNumbers, "floor" | "keepAbove">,
): Verdict {
  if (economy === undefined) {
    return { kind: "no-data" };
  }
  if (economy.highIncome) {
    return { kind: "high-income" };
  }
  const factor = factorOf(economy.level, anchor, floor);
  return factor >= keepAbove ? { kind: "near-apple", factor } : { kind: "priced", factor };
}

/** How Apple writes prices in a territory: the power of ten they are whole in, in cents, and their last digit there. */
export type Style = { unit: number; ending: number };

/** The style of one price: 4.99 is whole cents ending in 9, ₹499 whole rupees ending in 9, Rp 79,000 whole thousands. */
export function styleOf(cents: number): Style {
  let unit = 1;
  while (unit < 10_000_000 && cents % (unit * 10) === 0) {
    unit *= 10;
  }
  return { unit, ending: (cents / unit) % 10 };
}

/** Digits of `value` once the trailing `digit`s are dropped: 499 with 9 is 1, 449 with 9 is 2. */
function digitsBefore(value: number, digit: number): number {
  let text = String(value);
  while (text.length > 1 && text.endsWith(String(digit))) {
    text = text.slice(0, -1);
  }
  return text.length;
}

/**
 * How a territory writes prices near `target`: the style most of its `ladder` shares from half to
 * twice the target, so neither one round equalized price nor the ladder's far end decides it; a tie
 * goes to the `equalized` price's own style.
 */
export function territoryStyle(equalized: number, ladder: number[], target: number): Style {
  const near = ladder.filter((cents) => cents >= target / 2 && cents <= target * 2);
  const counts = new Map<string, { style: Style; count: number }>();
  for (const style of [styleOf(equalized), ...near.map(styleOf)]) {
    const key = `${style.unit}:${style.ending}`;
    const seen = counts.get(key) ?? { style, count: 0 };
    counts.set(key, { style, count: seen.count + 1 });
  }
  let best = { style: styleOf(equalized), count: 0 };
  for (const entry of counts.values()) {
    if (entry.count > best.count) {
      best = entry;
    }
  }
  return best.style;
}

/**
 * How plainly a price point reads in `style`, lower first, or null when it does not end the way
 * the territory's prices end: its own unit (₹299), one unit finer (₹289), then a round price (₹300).
 */
export function plainness(cents: number, { unit, ending }: Style): number | null {
  const ends = (step: number): boolean =>
    step >= 1 && cents % step === 0 && (cents / step) % 10 === ending;
  if (ends(unit)) {
    return digitsBefore(cents / unit, ending);
  }
  if (ends(unit / 10)) {
    return 10 + digitsBefore(cents / (unit / 10), ending);
  }
  if (cents % unit === 0) {
    return 20 + digitsBefore(cents / unit, 0);
  }
  return null;
}

/**
 * The price point `target` snaps to: the plainest within the first window that holds one, the
 * nearer of two as plain; with none in any window, the nearest point.
 */
export function snap(
  { target, style }: { target: number; style: Style },
  ladder: number[],
  windows: number[],
): number {
  if (ladder.length === 0) {
    throw new Error("snap needs at least one price point");
  }
  const distance = (cents: number): number => Math.abs(cents / target - 1);
  for (const window of windows) {
    let best: { cents: number; rank: number } | undefined;
    for (const cents of ladder) {
      const rank = plainness(cents, style);
      if (rank === null || distance(cents) > window) {
        continue;
      }
      if (
        best === undefined ||
        rank < best.rank ||
        (rank === best.rank && distance(cents) < distance(best.cents))
      ) {
        best = { cents, rank };
      }
    }
    if (best !== undefined) {
      return best.cents;
    }
  }
  return ladder.reduce((best, cents) => (distance(cents) < distance(best) ? cents : best));
}
