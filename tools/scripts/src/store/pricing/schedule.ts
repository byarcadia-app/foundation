// The app's price schedule in App Store Connect, through `asc api`: the prices set by hand in it,
// Apple's equalized prices of a price point, a territory's price points, and the one write that
// replaces the schedule. `asc` 5.14.1 has no command that sets several territories' app prices.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as z from "zod/mini";

import type { Asc } from "#src/store/asc.ts";
import { Refusal } from "#src/store/script.ts";

import { toCents } from "./prices.ts";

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

const relation = z.object({ data: z.object({ type: z.string(), id: z.string() }) });
const pointSchema = z.object({
  type: z.literal("appPricePoints"),
  id: z.string(),
  attributes: z.object({ customerPrice: z.string() }),
});
const page = <T extends z.ZodMiniType>(row: T) =>
  z.object({
    data: z.array(row),
    included: z.optional(z.array(z.unknown())),
    links: z.optional(z.object({ next: z.optional(z.string()) })),
  });

const manualSchema = z.extend(
  page(
    z.object({
      type: z.literal("appPrices"),
      attributes: z.object({ startDate: z.nullish(z.string()), endDate: z.nullish(z.string()) }),
      relationships: z.object({ appPricePoint: relation, territory: relation }),
    }),
  ),
  { included: z.array(z.unknown()) },
);
const ladderSchema = page(pointSchema);
const equalizedSchema = page(
  z.extend(pointSchema, { relationships: z.object({ territory: relation }) }),
);
const baseSchema = z.object({ data: z.object({ type: z.literal("territories"), id: z.string() }) });
const createdSchema = z.object({
  data: z.object({ type: z.literal("appPriceSchedules"), id: z.string() }),
});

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
export function readBaseTerritory(asc: Asc, app: string): string {
  return asc.json(["api", "GET", `/v1/appPriceSchedules/${app}/baseTerritory`], baseSchema).data.id;
}

/** The prices the schedule sets by hand that apply today or later, in the order Apple lists them. */
export function readManualPrices(
  asc: Asc,
  app: string,
  today: string = storeToday(),
): ManualPrice[] {
  const reply = onePage(
    asc.json(
      [
        "api",
        "GET",
        `/v1/appPriceSchedules/${app}/manualPrices`,
        "--query",
        "include=appPricePoint,territory",
        "--query",
        "limit=200",
      ],
      manualSchema,
    ),
    "the schedule's manual prices",
  );
  const points = new Map(
    reply.included.flatMap((row) => {
      const point = pointSchema.safeParse(row);
      return point.success ? [[point.data.id, point.data.attributes.customerPrice] as const] : [];
    }),
  );
  return reply.data.flatMap(({ attributes: { startDate, endDate }, relationships }) => {
    if (endDate != null && endDate <= today) {
      return [];
    }
    const price = points.get(relationships.appPricePoint.data.id);
    if (price === undefined) {
      throw new Refusal(
        `a manual price names price point ${relationships.appPricePoint.data.id}, which the reply leaves out`,
      );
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
export function readLadder(asc: Asc, app: string, territory: string): Point[] {
  const rows: z.infer<typeof pointSchema>[] = [];
  let args = [
    "api",
    "GET",
    `/v1/apps/${app}/appPricePoints`,
    "--query",
    `filter[territory]=${territory}`,
    "--query",
    "limit=200",
  ];
  // One call per page: `--paginate` holds every page to one timeout, which a slow page overruns.
  for (let read = 0; read < MAX_PAGES; read += 1) {
    const reply = asc.json(args, ladderSchema);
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

/** Apple's equalized price of `point` in every other territory, in cents, by territory. */
export function readEqualized(asc: Asc, point: Point): Map<string, number> {
  const reply = onePage(
    asc.json(
      [
        "api",
        "GET",
        `/v3/appPricePoints/${point.id}/equalizations`,
        "--query",
        "include=territory",
        "--query",
        "limit=200",
      ],
      equalizedSchema,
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
  app: string,
  { base, points }: Schedule,
): { data: Resource; included: Resource[] } {
  const ids = [...points.keys()].map((territory) => `\${price-${territory}}`);
  return {
    data: {
      type: "appPriceSchedules",
      attributes: {},
      relationships: {
        app: { data: { type: "apps", id: app } },
        baseTerritory: { data: { type: "territories", id: base } },
        manualPrices: { data: ids.map((id) => ({ type: "appPrices", id })) },
      },
    },
    included: [...points.entries()].map(([territory, point]) => ({
      type: "appPrices",
      id: `\${price-${territory}}`,
      attributes: { startDate: null, endDate: null },
      relationships: { appPricePoint: { data: { type: "appPricePoints", id: point.id } } },
    })),
  };
}

/** Replaces the app's schedule with `schedule`, whose points hold the base territory's. */
export function replaceSchedule(asc: Asc, app: string, schedule: Schedule): void {
  const { base, points } = schedule;
  if (!points.has(base)) {
    throw new Error(`the schedule needs a price in its base territory ${base}`);
  }
  const work = mkdtempSync(join(tmpdir(), "store-pricing-"));
  try {
    const body = join(work, "schedule.json");
    writeFileSync(body, JSON.stringify(scheduleBody(app, schedule)));
    asc.json(
      ["api", "POST", "/v1/appPriceSchedules", "--confirm", "--body-file", body],
      createdSchema,
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
