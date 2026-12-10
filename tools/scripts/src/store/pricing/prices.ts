// The app's prices as `store/pricing/prices.json` holds them: the base price, the numbers of the
// price-level rule and each territory's price by hand. `bascripts store pricing` holds the file to
// this shape offline, before it reads App Store Connect.

import { existsSync, readFileSync } from "node:fs";

import * as z from "zod/mini";

import { shownPath } from "#src/store/script.ts";

export const PRICES = "store/pricing/prices.json";

const CODE = /^[A-Z]{3}$/;
const CODE_RULE = "a territory is Apple's three-letter code, e.g. POL";
const territory = z.string().check(z.regex(CODE, CODE_RULE));
const price = z.string().check(z.regex(/^\d+(\.\d{1,2})?$/, "a price is a decimal, e.g. 19.99"));
const share = z.number().check(z.gt(0), z.lte(1));
const year = z.int().check(z.gte(2000), z.lte(2100));

const pricesSchema = z
  .strictObject({
    base: z.strictObject({ territory, price }),
    priceLevels: z.strictObject({
      anchor: territory,
      floor: share,
      keepAbove: share,
      windows: z.array(share).check(z.minLength(1)),
      years: z.strictObject({ level: year, income: year }),
    }),
    territories: z.record(z.string(), price),
  })
  .check(({ value: { base, priceLevels, territories }, issues }) => {
    const issue = (path: (string | number)[], message: string): void => {
      issues.push({ code: "custom", path, message, input: territories });
    };
    for (const code of Object.keys(territories)) {
      if (!CODE.test(code)) {
        issue(["territories", code], CODE_RULE);
      }
    }
    if (territories[base.territory] !== undefined) {
      issue(["territories", base.territory], "the base territory's price is `base.price`");
    }
    if (territories[priceLevels.anchor] === undefined) {
      issue(["territories"], `the anchor ${priceLevels.anchor} has no price by hand`);
    }
    if (priceLevels.floor >= priceLevels.keepAbove) {
      issue(["priceLevels", "floor"], "is under keepAbove");
    }
    priceLevels.windows.forEach((window, at) => {
      if (at > 0 && window <= (priceLevels.windows[at - 1] ?? 0)) {
        issue(["priceLevels", "windows", at], "each window is wider than the one before");
      }
    });
    const codes = Object.keys(territories);
    const sorted = codes.toSorted();
    if (codes.some((code, at) => code !== sorted[at])) {
      issue(["territories"], "the codes are in alphabetical order");
    }
  });

export type Prices = z.infer<typeof pricesSchema>;

/** The file's prices, or each way it breaks its shape: `prices.json · territories.POL — …`. */
export function loadPrices(
  path: string,
  root: string,
): { prices: Prices } | { findings: string[] } {
  const shown = shownPath(root, path);
  if (!existsSync(path)) {
    return { findings: [`${shown} — is missing`] };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    return {
      findings: [
        `${shown} — is not JSON: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }
  const parsed = pricesSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      findings: parsed.error.issues.map(
        (issue) => `${shown} · ${issue.path.join(".") || "(root)"} — ${issue.message}`,
      ),
    };
  }
  return { prices: parsed.data };
}

/** `amount`, a decimal price such as `19.99`, as a whole number of cents. */
export const toCents = (amount: string): number => Math.round(Number(amount) * 100);
