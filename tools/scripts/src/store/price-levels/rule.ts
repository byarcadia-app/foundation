// The price-level rule an app owns: its own module of pure functions, which `bascripts store
// price-levels` imports and runs. The Tool holds the rule's types and no threshold nor anchor; the
// numbers come from the app's `prices.json` and the policy from its module.

import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

import * as z from "zod/mini";

import { Refusal, shownPath } from "#src/store/script.ts";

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

/** How Apple writes prices in a territory: the power of ten they are whole in, in cents, and their last digit there. */
export type Style = { unit: number; ending: number };

/** The rule an app passes in: which territories are priced and at what factor, and the price point a target snaps to. */
export type Rule = {
  /** The verdict for one territory; `economy` undefined when a World Bank series lacks it. */
  verdictOf: (
    economy: Economy | undefined,
    anchor: { level: number; discount: number },
    numbers: Pick<RuleNumbers, "floor" | "keepAbove">,
  ) => Verdict;
  /** How a territory writes prices near `target`. */
  territoryStyle: (equalized: number, ladder: number[], target: number) => Style;
  /** The price point, in cents, `target` snaps to in `ladder`. */
  snap: (point: { target: number; style: Style }, ladder: number[], windows: number[]) => number;
};

/** Where an app keeps its rule, below its root. */
export const RULE = "scripts/store/pricing/rule.ts";

// The module's exports are the app's own code: each is held to be a function here and its result is
// parsed where `loadRule` wraps it, which is all a boundary can check of a function.
// oxlint-disable-next-line unicorn/no-instanceof-builtins -- a module imported in this realm exports functions of this realm; `typeof` is banned.
const fn = <T>(): z.ZodMiniType<T> => z.custom<T>((value) => value instanceof Function);
const moduleShape = z.object({
  verdictOf: fn<Rule["verdictOf"]>(),
  territoryStyle: fn<Rule["territoryStyle"]>(),
  snap: fn<Rule["snap"]>(),
});
const verdictSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("priced"), factor: z.number() }),
  z.object({ kind: z.literal("high-income") }),
  z.object({ kind: z.literal("near-apple"), factor: z.number() }),
  z.object({ kind: z.literal("no-data") }),
]);
const styleSchema = z.object({ unit: z.number(), ending: z.number() });
const centsSchema = z.number();

const TYPELESS = "MODULE_TYPELESS_PACKAGE_JSON";

/** Imports `href` and reads its exports, with Node's typeless-package warning held back: an app's `.ts` rule sits in a package that sets no `type`. */
async function importQuietly(href: string): Promise<ReturnType<typeof moduleShape.safeParse>> {
  const original = Object.getOwnPropertyDescriptor(process, "emitWarning");
  const emit = process.emitWarning.bind(process);
  Object.defineProperty(process, "emitWarning", {
    configurable: true,
    writable: true,
    value: (warning: string | Error, options?: { code?: string }): void => {
      if (options?.code !== TYPELESS) {
        emit(warning, options);
      }
    },
  });
  try {
    return moduleShape.safeParse(await import(href));
  } finally {
    if (original) {
      Object.defineProperty(process, "emitWarning", original);
    } else {
      Reflect.deleteProperty(process, "emitWarning");
    }
  }
}

/** The rule the module at `path` exports, each result parsed as the command reads it, or a refusal naming what is wrong. */
export async function loadRule(path: string, root: string): Promise<Rule> {
  const shown = shownPath(root, path);
  if (!existsSync(path)) {
    throw new Refusal(`${shown} is missing: the price-level rule is the app's own (--rule <file>)`);
  }
  let exported: Awaited<ReturnType<typeof importQuietly>>;
  try {
    exported = await importQuietly(pathToFileURL(path).href);
  } catch (error) {
    throw new Refusal(
      `${shown} cannot be imported: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!exported.success) {
    throw new Refusal(`${shown} must export the functions verdictOf, territoryStyle and snap`);
  }
  const { verdictOf, territoryStyle, snap } = exported.data;
  return {
    verdictOf: (...args) => verdictSchema.parse(verdictOf(...args)),
    territoryStyle: (...args) => styleSchema.parse(territoryStyle(...args)),
    snap: (...args) => centsSchema.parse(snap(...args)),
  };
}
