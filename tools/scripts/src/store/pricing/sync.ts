// `bascripts store pricing`: `store/pricing/prices.json` against a price schedule in App Store
// Connect, the app's or, when the file names one, an in-app purchase's. No flag prints the plan, every territory whose price changes; `--check` exits 1 on a
// change or a refusal; `--confirm` replaces the schedule, once the owner answers `y` at a terminal.

import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { appIdOf } from "#src/store/app.ts";
import { type Mode, runFlow, runOffline, type Tools } from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { Refusal, shownPath } from "#src/store/script.ts";

import { loadPrices, PRICES, type Prices, toCents } from "./prices.ts";
import {
  type ManualPrice,
  type Point,
  type Priced,
  pointAt,
  readBaseTerritory,
  readLadder,
  readManualPrices,
  replaceSchedule,
} from "./schedule.ts";

const USAGE =
  "usage: bascripts store pricing [--check | --confirm | --offline] [--prices <file>] [--app <id>]";

/** One territory whose price changes: the store's and the file's, null where Apple's equalized price applies. */
export type Change = {
  /** The day a current price set by hand ends, after which Apple's would apply. */
  ends?: string;
  territory: string;
  store: string | null;
  file: string | null;
  scheduled?: string;
};

export type Options = Mode & {
  offline: boolean;
  prices: string | undefined;
  app: string | undefined;
};

export function parseOptions(argv: string[]): Options {
  let values: {
    check?: boolean;
    confirm?: boolean;
    offline?: boolean;
    prices?: string;
    app?: string;
  };
  try {
    ({ values } = parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: {
        check: { type: "boolean" },
        confirm: { type: "boolean" },
        offline: { type: "boolean" },
        prices: { type: "string" },
        app: { type: "string" },
      },
    }));
  } catch (error) {
    throw new Refusal(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
  if (values.check === true && values.confirm === true) {
    throw new Refusal(`--check reads and --confirm writes; pass one — ${USAGE}`);
  }
  if (values.offline === true && (values.check || values.confirm)) {
    throw new Refusal(
      `--offline checks the file and reads no store: it cannot be combined with --check or --confirm — ${USAGE}`,
    );
  }
  return {
    check: values.check ?? false,
    confirm: values.confirm ?? false,
    offline: values.offline ?? false,
    prices: values.prices,
    app: values.app,
  };
}

/** Every price set by hand in the file, the base territory's first. */
function fileManual(prices: Prices): Map<string, string> {
  return new Map([
    [prices.base.territory, prices.base.price],
    ...Object.entries(prices.territories),
  ]);
}

/** The changes from the store's manual prices to the file's, in territory order. */
export function changesOf(store: ManualPrice[], file: Map<string, string>): Change[] {
  const current = new Map<string, string>();
  const changes: Change[] = [];
  for (const price of store) {
    if (price.startDate === null) {
      current.set(price.territory, price.price);
      if (price.endDate !== null) {
        const wants = file.get(price.territory) ?? null;
        changes.push({
          territory: price.territory,
          store: price.price,
          file: wants,
          ends: price.endDate,
        });
      }
    } else {
      changes.push({
        territory: price.territory,
        store: price.price,
        file: null,
        scheduled: price.startDate,
      });
    }
  }
  for (const territory of new Set([...current.keys(), ...file.keys()])) {
    const [had, wants] = [current.get(territory) ?? null, file.get(territory) ?? null];
    const ending = changes.some((it) => it.territory === territory && it.ends !== undefined);
    if (ending) {
      continue;
    }
    if (had === null || wants === null ? had !== wants : toCents(had) !== toCents(wants)) {
      changes.push({ territory, store: had, file: wants });
    }
  }
  return changes.toSorted((a, b) => a.territory.localeCompare(b.territory));
}

/** One line of the plan: `POL — Apple's → 19.99`. */
export function describeChange({ territory, store, file, scheduled, ends }: Change): string {
  if (ends !== undefined) {
    return `${territory} — ${store ?? "Apple's"} until ${ends} → ${file ?? "Apple's"}`;
  }
  if (scheduled !== undefined) {
    return `${territory} — ${store ?? "Apple's"} from ${scheduled} is dropped`;
  }
  return `${territory} — ${store ?? "Apple's"} → ${file ?? "Apple's"}`;
}

type Plan = { changes: Change[]; refusals: string[]; points: Map<string, Point> };

/** The plan: the changes, and the price point of every price in the file when any changes. */
function plan(asc: Asc, priced: Priced, prices: Prices): Plan {
  const base = readBaseTerritory(asc, priced);
  const refusals: string[] = [];
  if (base !== prices.base.territory) {
    refusals.push(
      `the schedule's base territory is ${base}, the file's ${prices.base.territory}; change it in App Store Connect or in the file`,
    );
  }
  const file = fileManual(prices);
  const changes = changesOf(readManualPrices(asc, priced), file);
  const points = new Map<string, Point>();
  // The write replaces the whole schedule, so it needs every price's point, not only the changed ones.
  if (changes.length > 0) {
    for (const [territory, price] of file) {
      try {
        points.set(territory, pointAt(readLadder(asc, priced, territory), territory, price));
      } catch (error) {
        if (!(error instanceof Refusal)) {
          throw error;
        }
        refusals.push(error.message);
      }
    }
  }
  return { changes, refusals, points };
}

/** `argv` run on the Consumer App at `root`: its `store/pricing/prices.json`, or the file `--prices` names. */
export async function main(argv: string[], { asc, terminal }: Tools, root: string): Promise<void> {
  const options = parseOptions(argv);
  const path = resolve(options.prices ?? join(root, PRICES));
  const shown = shownPath(root, path);
  let prices: Prices | undefined;
  const offline = (): number => {
    const loaded = loadPrices(path, root);
    if ("findings" in loaded) {
      for (const finding of loaded.findings) {
        console.log(`store pricing — ${finding}`);
      }
      return loaded.findings.length;
    }
    prices = loaded.prices;
    return 0;
  };
  if (options.offline) {
    runOffline({
      shown,
      offline: () => {
        const found = offline();
        if (found === 0 && prices !== undefined) {
          const count = Object.keys(prices.territories).length;
          console.log(
            `store pricing — ${shown} holds the base price and ${count} territory price(s).`,
          );
        }
        return found;
      },
    });
    return;
  }
  await runFlow(
    options,
    {
      name: "store pricing",
      shown,
      drift: "changed price(s)",
      offline,
      assess: () => {
        if (prices === undefined) {
          throw new Refusal(`${shown} breaks its shape; the findings above say how`);
        }
        asc.requirePinned();
        const { inAppPurchase } = prices;
        // An in-app purchase's schedule is its own: the app's id plays no part in it.
        const priced: Priced =
          inAppPurchase === undefined ? { app: appIdOf(options.app, root) } : { inAppPurchase };
        const { changes, refusals, points } = plan(asc, priced, prices);
        for (const change of changes) {
          console.log(`store pricing — ${describeChange(change)}`);
        }
        for (const refusal of refusals) {
          console.log(`store pricing — refused: ${refusal}`);
        }
        console.log(
          `store pricing — ${changes.length} territory price(s) change, ${refusals.length} refusal(s); every other territory keeps Apple's equalized price.`,
        );
        const base = prices.base.territory;
        return {
          drift: changes.length,
          refusals: refusals.length,
          target:
            "app" in priced
              ? { name: "the app's price schedule", id: priced.app }
              : { name: "the in-app purchase's price schedule", id: priced.inAppPurchase },
          apply: () => {
            replaceSchedule(asc, priced, { base, points });
            console.log(
              `store pricing — replaced the schedule with ${points.size} manual price(s) from today; run \`bascripts store pricing --check\` to read it back.`,
            );
          },
        };
      },
    },
    terminal,
  );
}
