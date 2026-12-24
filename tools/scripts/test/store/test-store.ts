// A price schedule a test holds in memory and answers `asc api` from, as App Store Connect would:
// the base territory, the manual prices, each territory's price points and their equalizations.

import { readFileSync } from "node:fs";

import type { Asc } from "#src/store/asc.ts";

import { fakeAsc, flagOf } from "./test-tools.ts";

/** A territory's price points, as Apple's customer prices. */
export type Ladders = Record<string, string[]>;

/** The id of `territory`'s price point at `price`. */
export const pointId = (territory: string, price: string): string => `${territory}:${price}`;

/** The API's names for the app's schedule and an in-app purchase's, as `schedule.ts` sends them. */
const NAMES = {
  app: {
    schedule: "appPriceSchedules",
    price: "appPrices",
    point: "appPricePoints",
    pointOf: "appPricePoint",
    ladder: "/appPricePoints",
  },
  inAppPurchase: {
    schedule: "inAppPurchasePriceSchedules",
    price: "inAppPurchasePrices",
    point: "inAppPurchasePricePoints",
    pointOf: "inAppPurchasePricePoint",
    ladder: "/pricePoints",
  },
} as const;

/** Whose schedule a fake store holds. */
export type StoreKind = keyof typeof NAMES;

/** Each schedule a test's store was sent, as its bodies parsed. */
export type Sent = { bodies: unknown[] };

/**
 * An `asc` over a store whose schedule has `base` as its base territory and `manual` set by hand
 * (`{ USA: "4.99" }`, or `[territory, price, startDate]` rows), with `ladders` as price points and
 * `equalized` as the equalizations of every point but the ones `equalizedBy` names by their id.
 */
export function fakeStore({
  kind = "app",
  base = "USA",
  manual,
  ladders,
  equalized = {},
  equalizedBy = {},
}: {
  kind?: StoreKind;
  base?: string;
  manual: Record<string, string> | [string, string, string | null][];
  ladders: Ladders;
  equalized?: Record<string, string>;
  equalizedBy?: Record<string, Record<string, string>>;
}): { asc: Asc; calls: string[]; sent: Sent } {
  const rows = Array.isArray(manual)
    ? manual
    : Object.entries(manual).map(([t, p]): [string, string, null] => [t, p, null]);
  const names = NAMES[kind];
  /** `territory`'s price point at `price`, as Apple lists it. */
  const point = (territory: string, price: string) => ({
    type: names.point,
    id: pointId(territory, price),
    attributes: { customerPrice: price },
  });
  const sent: Sent = { bodies: [] };
  const { asc, calls } = fakeAsc((call, { args }) => {
    if (call.startsWith(`api GET /v1/${names.schedule}/`) && call.includes("/baseTerritory")) {
      return { data: { type: "territories", id: base } };
    }
    if (call.includes("/manualPrices")) {
      return {
        data: rows.map(([territory, price, startDate]) => ({
          type: names.price,
          attributes: { startDate, endDate: null },
          relationships: {
            [names.pointOf]: { data: { type: names.point, id: pointId(territory, price) } },
            territory: { data: { type: "territories", id: territory } },
          },
        })),
        included: [
          ...rows.map(([territory, price]) => point(territory, price)),
          ...rows.map(([territory]) => ({ type: "territories", id: territory })),
        ],
      };
    }
    if (call.includes(`${names.ladder} --query filter[territory]=`)) {
      const territory = flagOf(args, "--query")?.replace("filter[territory]=", "") ?? "";
      return {
        data: ["0.0", ...(ladders[territory] ?? [])].map((price) => point(territory, price)),
      };
    }
    if (call.includes("/equalizations")) {
      const of = /\/([^/ ]+)\/equalizations/.exec(call)?.[1] ?? "";
      return {
        data: Object.entries(equalizedBy[of] ?? equalized).map(([territory, price]) => ({
          ...point(territory, price),
          relationships: { territory: { data: { type: "territories", id: territory } } },
        })),
      };
    }
    if (call.startsWith(`api POST /v1/${names.schedule} --confirm --body-file `)) {
      sent.bodies.push(JSON.parse(readFileSync(flagOf(args, "--body-file") ?? "", "utf8")));
      return { data: { type: names.schedule, id: "1000000001" } };
    }
    return undefined;
  });
  return { asc, calls, sent };
}
