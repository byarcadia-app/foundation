// `bascripts store price-levels`: the prices a rule sets from the World Bank's editions and Apple's
// price points, an offer's (a file with `fullPrice`) also held to its full price (`hold.ts`). No flag
// prints how they differ from the prices file; `--write` puts them in it, the anchor's kept.

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import type { Tools } from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { PRICES, type Prices, requirePrices, writePrices } from "#src/store/pricing/prices.ts";
import {
  type Point,
  type Priced,
  pointAt,
  pricedBy,
  readEqualized,
  readLadder,
} from "#src/store/pricing/schedule.ts";
import { discountOf, type FullPrice, percentOf, requireFullPrice } from "#src/store/pricing/tie.ts";
import { Refusal, shownPath } from "#src/store/script.ts";

import { defaultRule } from "./default-rule.ts";
import { derive, differences, type Derived } from "./derive.ts";
import { type Held, holdDiscount } from "./hold.ts";
import { economyOf, readEconomies } from "./owid.ts";
import { loadRule, type Rule, RULE } from "./rule.ts";

const USAGE =
  "usage: bascripts store price-levels [--write] [--prices <file>] [--rule <file>] [--app <id>]";

/** What the rule derives, and for an offer what its tie holds to the full price. */
type Ruled = Derived & { held?: Held };

async function derived(
  {
    asc,
    priced,
    prices,
    rule,
    full,
  }: { asc: Asc; priced: Priced; prices: Prices; rule: Rule; full: FullPrice | undefined },
  readEconomy: typeof readEconomies,
): Promise<Ruled> {
  const economies = await readEconomy(prices.priceLevels.years);
  asc.requirePinned();
  // A territory's ladder is several slow requests, and the rule and the tie both read it.
  const ladders = new Map<string, Point[]>();
  const ladder = (territory: string): Point[] => {
    const points = ladders.get(territory) ?? readLadder(asc, priced, territory);
    ladders.set(territory, points);
    return points;
  };
  const { territory: base, price } = prices.base;
  const equalized = readEqualized(asc, pointAt(ladder(base), base, price), priced);
  const ruled = derive(prices, equalized, {
    economyAt: (territory) => economyOf(economies, territory),
    ladder,
    rule,
  });
  if (full === undefined) {
    return ruled;
  }
  const held = holdDiscount({ prices, derived: ruled.territories }, full, {
    equalized,
    ladder,
    rule,
  });
  return { ...ruled, territories: held.territories, held };
}

/** The lines that say what the tie of an offer did to the rule's prices, and what it cannot do. */
function describeHeld(
  { lowered, leftToApple, tooNear }: Held,
  full: FullPrice,
  shown: string,
): string[] {
  const share = percentOf(full.minimum);
  return [
    ...lowered.map(
      ({ territory, from, to, full: price }) =>
        `${territory} — lowered from ${from} to ${to}, to stay ${share} under ${price}`,
    ),
    ...leftToApple.map((territory) => `${territory} — left to Apple, as ${full.shown} leaves it`),
    ...tooNear.map(
      ({ territory, price, full: fullPrice }) =>
        `${territory} — ${price} is set by hand and is ${discountOf(fullPrice, price)} under ${fullPrice}, less than ${share}; change it in ${shown}`,
    ),
  ];
}

function parseOptions(argv: string[]): {
  write: boolean;
  prices: string | undefined;
  rule: string | undefined;
  app: string | undefined;
} {
  try {
    const { values } = parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: {
        write: { type: "boolean" },
        prices: { type: "string" },
        rule: { type: "string" },
        app: { type: "string" },
      },
    });
    return {
      write: values.write === true,
      prices: values.prices,
      rule: values.rule,
      app: values.app,
    };
  } catch (error) {
    throw new Refusal(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
}

/** The rule `--rule` names, else the app's own at `RULE`, else the Tool's, with the name a line calls it by. */
async function ruleOf(
  named: string | undefined,
  root: string,
): Promise<{ rule: Rule; ruleName: string }> {
  const own = join(root, RULE);
  if (named === undefined && !existsSync(own)) {
    return { rule: defaultRule, ruleName: "the Tool's rule" };
  }
  const path = resolve(named ?? own);
  return { rule: await loadRule(path, root), ruleName: shownPath(root, path) };
}

/**
 * Runs the command on the app at `root`. `readEconomy` is the World Bank reader, which a test
 * replaces so no network is read.
 */
export async function main(
  argv: string[],
  { asc, readEconomy = readEconomies }: Pick<Tools, "asc"> & { readEconomy?: typeof readEconomies },
  root: string,
): Promise<void> {
  const options = parseOptions(argv);
  const path = resolve(options.prices ?? join(root, PRICES));
  const shown = shownPath(root, path);
  const prices = requirePrices(path, root);
  const full =
    prices.fullPrice === undefined ? undefined : requireFullPrice(prices.fullPrice, root);
  const { rule, ruleName } = await ruleOf(options.rule, root);
  const priced = pricedBy(prices, options.app, root);
  const { territories, noData, discount, held } = await derived(
    { asc, priced, prices, rule, full },
    readEconomy,
  );
  const name = "store price-levels";
  console.log(
    `${name} — ${prices.priceLevels.anchor} pays ${discount.toFixed(3)} of Apple's price; ${ruleName} prices ${Object.keys(territories).length - 1} other territories`,
  );
  if (noData.length > 0) {
    console.log(`${name} — no World Bank data, so Apple's price: ${noData.join(", ")}`);
  }
  if (full !== undefined && held !== undefined) {
    for (const line of describeHeld(held, full, shown)) {
      console.log(`${name} — ${line}`);
    }
  }
  const lines = differences(prices.territories, territories);
  for (const line of lines) {
    console.log(`${name} — ${line}`);
  }
  if (lines.length === 0) {
    console.log(`${name} — ${shown} already holds the rule's prices.`);
    return;
  }
  if (!options.write) {
    console.log(`${name} — ${lines.length} price(s) differ; --write puts them in ${shown}.`);
    return;
  }
  writePrices(path, { ...prices, territories });
  requirePrices(path, root);
  console.log(
    `${name} — wrote ${lines.length} price(s) to ${shown}; \`bascripts store pricing\` prints the plan.`,
  );
}
