// `bascripts store price-levels`: the prices a price-level rule sets, from the World Bank's pinned
// editions and Apple's equalized prices and price points, read through `asc`. No flag prints how they
// differ from `store/pricing/prices.json`; `--write` puts them in it, the anchor's kept.

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { appIdOf } from "#src/store/app.ts";
import type { Tools } from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { PRICES, type Prices, requirePrices, writePrices } from "#src/store/pricing/prices.ts";
import { type Priced, pointAt, readEqualized, readLadder } from "#src/store/pricing/schedule.ts";
import { Refusal, shownPath } from "#src/store/script.ts";

import { defaultRule } from "./default-rule.ts";
import { derive, differences, type Derived } from "./derive.ts";
import { economyOf, readEconomies } from "./owid.ts";
import { loadRule, type Rule, RULE } from "./rule.ts";

const USAGE =
  "usage: bascripts store price-levels [--write] [--prices <file>] [--rule <file>] [--app <id>]";

async function derived(
  { asc, priced, prices, rule }: { asc: Asc; priced: Priced; prices: Prices; rule: Rule },
  readEconomy: typeof readEconomies,
): Promise<Derived> {
  const economies = await readEconomy(prices.priceLevels.years);
  asc.requirePinned();
  const { territory: base, price } = prices.base;
  const point = pointAt(readLadder(asc, priced, base), base, price);
  const equalized = readEqualized(asc, point, priced);
  return derive(prices, equalized, {
    economyAt: (territory) => economyOf(economies, territory),
    ladder: (territory) => readLadder(asc, priced, territory),
    rule,
  });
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
  const { rule, ruleName } = await ruleOf(options.rule, root);
  const { inAppPurchase } = prices;
  // An in-app purchase's prices are its own: the app's id plays no part in them.
  const priced: Priced =
    inAppPurchase === undefined ? { app: appIdOf(options.app, root) } : { inAppPurchase };
  const { territories, noData, discount } = await derived(
    { asc, priced, prices, rule },
    readEconomy,
  );
  const name = "store price-levels";
  console.log(
    `${name} — ${prices.priceLevels.anchor} pays ${discount.toFixed(3)} of Apple's price; ${ruleName} prices ${Object.keys(territories).length - 1} other territories`,
  );
  if (noData.length > 0) {
    console.log(`${name} — no World Bank data, so Apple's price: ${noData.join(", ")}`);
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
