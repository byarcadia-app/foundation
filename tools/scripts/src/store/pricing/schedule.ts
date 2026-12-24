// An app's or an in-app purchase's price schedule through `asc api`: its prices by hand, a point's
// equalized prices, a territory's points and the one write that replaces it. `asc` 5.14.1 has no
// command that sets several territories' prices.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as z from "zod/mini";

import { appIdOf } from "#src/store/app.ts";
import type { Asc } from "#src/store/asc.ts";
import { Refusal } from "#src/store/script.ts";

import { type Prices, toCents } from "./prices.ts";

// A territory lists about 800 app price points, four pages of 200.
const MAX_PAGES = 20;

/** One price point: its id and the price a customer pays, in cents. */
export type Point = { id: string; cents: number; price: string };

/** One price set by hand: its territory, its price, the day it starts (null once started) and the day it ends (null for never). */
export type ManualPrice = {
  territory: string;
  price: string;
  startDate: string | null;
  endDate: string | null;
};

/**
 * What a schedule prices, by its App Store Connect id: the app, or an in-app purchase such as the
 * Non-Consumable lifetime licence of a free app.
 */
export type Priced = { app: string } | { inAppPurchase: string };

/** What `prices` price: the in-app purchase they name, else the app `app` or `eas.json` names. */
export function pricedBy(prices: Prices, app: string | undefined, root: string): Priced {
  // An in-app purchase's schedule is its own: the app's id plays no part in it.
  return prices.inAppPurchase === undefined
    ? { app: appIdOf(app, root) }
    : { inAppPurchase: prices.inAppPurchase };
}

/** The API's names for one kind of schedule. */
type Kind = {
  schedule: string;
  price: string;
  point: string;
  /** The relationship of a price to its price point. */
  pointOf: string;
  /** The relationship of a schedule to what it prices, and that resource's type. */
  owner: { relationship: string; type: string };
  ladder: (id: string) => string;
  equalizations: (point: string) => string;
};

const APP: Kind = {
  schedule: "appPriceSchedules",
  price: "appPrices",
  point: "appPricePoints",
  pointOf: "appPricePoint",
  owner: { relationship: "app", type: "apps" },
  ladder: (id) => `/v1/apps/${id}/appPricePoints`,
  equalizations: (point) => `/v3/appPricePoints/${point}/equalizations`,
};

const IN_APP_PURCHASE: Kind = {
  schedule: "inAppPurchasePriceSchedules",
  price: "inAppPurchasePrices",
  point: "inAppPurchasePricePoints",
  pointOf: "inAppPurchasePricePoint",
  owner: { relationship: "inAppPurchase", type: "inAppPurchases" },
  ladder: (id) => `/v2/inAppPurchases/${id}/pricePoints`,
  equalizations: (point) => `/v1/inAppPurchasePricePoints/${point}/equalizations`,
};

/** The kind of `priced` and the id its schedule carries, which is the id of what it prices. */
function kindOf(priced: Priced): { kind: Kind; id: string } {
  return "app" in priced
    ? { kind: APP, id: priced.app }
    : { kind: IN_APP_PURCHASE, id: priced.inAppPurchase };
}

const relation = z.object({ data: z.object({ type: z.string(), id: z.string() }) });
const pointSchema = (kind: Kind) =>
  z.object({
    type: z.literal(kind.point),
    id: z.string(),
    attributes: z.object({ customerPrice: z.string() }),
  });
const page = <T extends z.ZodMiniType>(row: T) =>
  z.object({
    data: z.array(row),
    included: z.optional(z.array(z.unknown())),
    links: z.optional(z.object({ next: z.optional(z.string()) })),
  });

const manualSchema = (kind: Kind) =>
  z.extend(
    page(
      z.object({
        type: z.literal(kind.price),
        attributes: z.object({ startDate: z.nullish(z.string()), endDate: z.nullish(z.string()) }),
        // The price point's relationship is named for the kind; it is parsed where it is read.
        relationships: z.looseObject({ territory: relation }),
      }),
    ),
    { included: z.array(z.unknown()) },
  );
const ladderSchema = (kind: Kind) => page(pointSchema(kind));
const equalizedSchema = (kind: Kind) =>
  page(z.extend(pointSchema(kind), { relationships: z.object({ territory: relation }) }));
const baseSchema = z.object({ data: z.object({ type: z.literal("territories"), id: z.string() }) });
const createdSchema = (kind: Kind) =>
  z.object({ data: z.object({ type: z.literal(kind.schedule), id: z.string() }) });

/** Gives each `asc` request 120 s unless `ASC_TIMEOUT` says otherwise: a page of price points can take longer than asc's default. */
export function allowSlowPages(env: Record<string, string | undefined> = process.env): void {
  env.ASC_TIMEOUT ??= "120s";
}

/** Today's date in App Store Connect, which counts days in US Pacific time. */
export function storeToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now);
}

/** A collection read in one page of 200, or the run ends: what it reads never runs past 200 rows. */
function onePage<T extends { links?: { next?: string | undefined } | undefined }>(
  reply: T,
  what: string,
): T {
  if (reply.links?.next !== undefined) {
    throw new Refusal(`${what} runs past one page of 200; this script reads one`);
  }
  return reply;
}

/** The schedule's base territory, `USA`. */
export function readBaseTerritory(asc: Asc, priced: Priced): string {
  const { kind, id } = kindOf(priced);
  return asc.json(["api", "GET", `/v1/${kind.schedule}/${id}/baseTerritory`], baseSchema).data.id;
}

/** The prices the schedule sets by hand that apply today or later, in the order Apple lists them. */
export function readManualPrices(
  asc: Asc,
  priced: Priced,
  today: string = storeToday(),
): ManualPrice[] {
  const { kind, id } = kindOf(priced);
  const reply = onePage(
    asc.json(
      [
        "api",
        "GET",
        `/v1/${kind.schedule}/${id}/manualPrices`,
        "--query",
        `include=${kind.pointOf},territory`,
        "--query",
        "limit=200",
      ],
      manualSchema(kind),
    ),
    "the schedule's manual prices",
  );
  const points = new Map(
    reply.included.flatMap((row) => {
      const point = pointSchema(kind).safeParse(row);
      return point.success ? [[point.data.id, point.data.attributes.customerPrice] as const] : [];
    }),
  );
  return reply.data.flatMap(({ attributes: { startDate, endDate }, relationships }) => {
    if (endDate != null && endDate <= today) {
      return [];
    }
    const pointId = relation.parse(relationships[kind.pointOf]).data.id;
    const price = points.get(pointId);
    if (price === undefined) {
      throw new Refusal(`a manual price names price point ${pointId}, which the reply leaves out`);
    }
    const started = startDate == null || startDate <= today;
    return [
      {
        territory: relationships.territory.data.id,
        price,
        startDate: started ? null : startDate,
        endDate: endDate ?? null,
      },
    ];
  });
}

/** A territory's price points, cheapest first. */
export function readLadder(asc: Asc, priced: Priced, territory: string): Point[] {
  const { kind, id: pricedId } = kindOf(priced);
  const rows: { id: string; attributes: { customerPrice: string } }[] = [];
  let args = [
    "api",
    "GET",
    kind.ladder(pricedId),
    "--query",
    `filter[territory]=${territory}`,
    "--query",
    "limit=200",
  ];
  // One call per page: `--paginate` holds every page to one timeout, which a slow page overruns.
  for (let read = 0; read < MAX_PAGES; read += 1) {
    const reply = asc.json(args, ladderSchema(kind));
    rows.push(...reply.data);
    const next = reply.links?.next;
    if (next === undefined) {
      return rows
        .map(({ id, attributes: { customerPrice } }) => ({
          id,
          cents: toCents(customerPrice),
          price: customerPrice,
        }))
        .filter((point) => point.cents > 0)
        .toSorted((a, b) => a.cents - b.cents);
    }
    args = ["api", "GET", next];
  }
  throw new Refusal(`${territory} lists more than ${MAX_PAGES} pages of price points`);
}

/** The price point of `price` in `territory`'s ladder, or the run ends. */
export function pointAt(ladder: Point[], territory: string, price: string): Point {
  const point = ladder.find((it) => it.cents === toCents(price));
  if (point === undefined) {
    throw new Refusal(`${territory} has no price point at ${price}`);
  }
  return point;
}

/**
 * Apple's equalized price of `point` in every other territory, in cents, by territory. `priced`
 * names whose price point it is: the app's when absent.
 */
export function readEqualized(asc: Asc, point: Point, priced?: Priced): Map<string, number> {
  const kind = priced === undefined ? APP : kindOf(priced).kind;
  const reply = onePage(
    asc.json(
      [
        "api",
        "GET",
        kind.equalizations(point.id),
        "--query",
        "include=territory",
        "--query",
        "limit=200",
      ],
      equalizedSchema(kind),
    ),
    "the equalized prices",
  );
  return new Map(
    reply.data.map((row) => [
      row.relationships.territory.data.id,
      toCents(row.attributes.customerPrice),
    ]),
  );
}

/** A schedule to write: its base territory and the price point of every price set by hand, by territory. */
export type Schedule = { base: string; points: Map<string, Point> };

/** A resource of the request that replaces the schedule: its type, its id when it has one, what it holds and what it relates to. */
type Resource = {
  type: string;
  id?: string;
  attributes?: object;
  relationships?: Record<string, { data: Resource | Resource[] }>;
};

/** The body of the one request that replaces the schedule: every price set by hand, from today on. */
export function scheduleBody(
  priced: Priced,
  { base, points }: Schedule,
): { data: Resource; included: Resource[] } {
  const { kind, id } = kindOf(priced);
  const ids = [...points.keys()].map((territory) => `\${price-${territory}}`);
  return {
    data: {
      type: kind.schedule,
      attributes: {},
      relationships: {
        [kind.owner.relationship]: { data: { type: kind.owner.type, id } },
        baseTerritory: { data: { type: "territories", id: base } },
        manualPrices: { data: ids.map((price) => ({ type: kind.price, id: price })) },
      },
    },
    included: [...points.entries()].map(([territory, point]) => ({
      type: kind.price,
      id: `\${price-${territory}}`,
      attributes: { startDate: null, endDate: null },
      relationships: { [kind.pointOf]: { data: { type: kind.point, id: point.id } } },
    })),
  };
}

/** Replaces the schedule of `priced` with `schedule`, whose points hold the base territory's. */
export function replaceSchedule(asc: Asc, priced: Priced, schedule: Schedule): void {
  const { kind } = kindOf(priced);
  const { base, points } = schedule;
  if (!points.has(base)) {
    throw new Error(`the schedule needs a price in its base territory ${base}`);
  }
  const work = mkdtempSync(join(tmpdir(), "store-pricing-"));
  try {
    const body = join(work, "schedule.json");
    writeFileSync(body, JSON.stringify(scheduleBody(priced, schedule)));
    asc.json(
      ["api", "POST", `/v1/${kind.schedule}`, "--confirm", "--body-file", body],
      createdSchema(kind),
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
