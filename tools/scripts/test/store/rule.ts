// A price-level rule with a policy of its own, as an app passes one to `bascripts store price-levels`
// in place of the Tool's: every territory below high income pays half, at its cheapest price point.

import type { Rule } from "#src/store/price-levels/rule.ts";

export const verdictOf: Rule["verdictOf"] = (economy) => {
  if (economy === undefined) {
    return { kind: "no-data" };
  }
  return economy.highIncome ? { kind: "high-income" } : { kind: "priced", factor: 0.5 };
};

export const territoryStyle: Rule["territoryStyle"] = () => ({ unit: 1, ending: 9 });

export const snap: Rule["snap"] = (_point, ladder) => Math.min(...ladder);
