// `bascripts store discounts`: a Markdown table of the full price, the offer and the discount in every
// territory, for an offer's prices file that names its full price, then each territory under the
// discount. It reads the two price files and Apple's equalized prices and writes nothing.

import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import type { Tools } from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { Refusal, shownPath } from "#src/store/script.ts";

import { manualOf, PRICES, type Prices, requirePrices } from "./prices.ts";
import { pointAt, pricedBy, readEqualized, readLadder } from "./schedule.ts";
import { breachLine, discountOf, keepsDiscount, percentOf, requireFullPrice } from "./tie.ts";

const NAME = "store discounts";

const USAGE = "usage: bascripts store discounts [--prices <file>] [--app <id>]";

function parseOptions(argv: string[]): { prices: string | undefined; app: string | undefined } {
  try {
    const { values } = parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: { prices: { type: "string" }, app: { type: "string" } },
    });
    return { prices: values.prices, app: values.app };
  } catch (error) {
    throw new Refusal(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
}

/** The price a customer pays in every territory: the file's by hand, else Apple's equalized one. */
function pricesEverywhere(
  prices: Prices,
  { asc, app, root }: { asc: Asc; app: string | undefined; root: string },
): Map<string, string> {
  const priced = pricedBy(prices, app, root);
  const { territory, price } = prices.base;
  const point = pointAt(readLadder(asc, priced, territory), territory, price);
  const apple = [...readEqualized(asc, point, priced)].map(
    ([code, cents]) => [code, String(cents / 100)] as const,
  );
  return new Map([...apple, ...manualOf(prices)]);
}

/** A price as the table prints it: `299` for Apple's `299.0`. */
const priceText = (price: string | undefined): string =>
  price === undefined ? "—" : String(Number(price));

/** Whose price by hand a territory has: both files', one's, or neither's. */
function setBy(inFull: boolean, inOffer: boolean): string {
  if (inFull && inOffer) {
    return "the files";
  }
  if (inFull || inOffer) {
    return inFull ? "the full price's file" : "the offer's file";
  }
  return "Apple";
}

/** `argv` run on the Consumer App at `root`: the offer's file `--prices` names. */
export async function main(
  argv: string[],
  { asc }: Pick<Tools, "asc">,
  root: string,
): Promise<void> {
  const options = parseOptions(argv);
  const path = resolve(options.prices ?? join(root, PRICES));
  const offer = requirePrices(path, root);
  if (offer.fullPrice === undefined) {
    throw new Refusal(
      `${shownPath(root, path)} names no fullPrice, so there is no discount to print; pass an offer's file with --prices`,
    );
  }
  const full = requireFullPrice(offer.fullPrice, root);
  asc.requirePinned();
  const store = { asc, app: options.app, root };
  const fullPrices = pricesEverywhere(full.prices, store);
  const offerPrices = pricesEverywhere(offer, store);
  const [fullByHand, offerByHand] = [manualOf(full.prices), manualOf(offer)];

  console.log("| territory | full | offer | discount | set by |");
  console.log("| --- | --- | --- | --- | --- |");
  const near: string[] = [];
  const territories = [...new Set([...fullPrices.keys(), ...offerPrices.keys()])].toSorted();
  for (const territory of territories) {
    const [fullPrice, offerPrice] = [fullPrices.get(territory), offerPrices.get(territory)];
    const by = setBy(fullByHand.has(territory), offerByHand.has(territory));
    let discount = "—";
    if (fullPrice !== undefined && offerPrice !== undefined) {
      discount = discountOf(fullPrice, offerPrice);
      if (!keepsDiscount(fullPrice, offerPrice, full.minimum)) {
        const prices = { full: priceText(fullPrice), offer: priceText(offerPrice) };
        near.push(breachLine(territory, { ...prices, minimum: full.minimum }));
      }
    }
    console.log(
      `| ${territory} | ${priceText(fullPrice)} | ${priceText(offerPrice)} | ${discount} | ${by} |`,
    );
  }
  console.log("");
  for (const line of near) {
    console.log(`${NAME} — ${line}`);
  }
  console.log(
    `${NAME} — ${near.length} of ${territories.length} territories are less than ${percentOf(full.minimum)} under the full price.`,
  );
  return Promise.resolve();
}
