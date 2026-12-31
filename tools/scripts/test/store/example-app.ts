// Example, the made-up app the tests run on, never the one `store/` holds: its settings and a
// Listing that keeps every rule, written to a temporary directory. The tests pass whatever `store/`
// holds.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { Settings } from "#src/store/listing/rules.ts";
import type { Prices } from "#src/store/pricing/prices.ts";

export const SETTINGS: Settings = {
  brand: "Example",
  locales: ["en-US", "en-GB", "de-DE", "pl"],
};

export const VERSION = "1.0.0";

/** The App Store Connect id of Example. */
export const ASC_APP_ID = "1000000001";

/** `content` written at `path`, its directories made. */
export function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const made: string[] = [];

/** A fresh temporary directory, for a test to fill; `removeTemporary` removes every one. */
export function temporaryDirectory(): string {
  const dir = mkdtempSync(join(tmpdir(), "listing-"));
  made.push(dir);
  return dir;
}

export function removeTemporary(): void {
  for (const dir of made.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** In a fresh directory, a Listing of `version` in every locale of `SETTINGS` that keeps every rule; its path. */
export function keptListing(version: string = VERSION): string {
  const dir = temporaryDirectory();
  for (const locale of SETTINGS.locales) {
    write(
      join(dir, "app-info", `${locale}.json`),
      JSON.stringify({ name: "Example: Sun Arc", subtitle: "Sunrise and sunset" }),
    );
    write(
      join(dir, "version", version, `${locale}.json`),
      JSON.stringify({
        keywords: "sunrise,sunset",
        description: "The sun's path.",
        whatsNew: "New.",
      }),
    );
  }
  write(join(dir, "blocked-terms.txt"), "AR$\nweather forecast\n");
  write(join(dir, "tracked-keywords.json"), '{"us":["sunrise"],"gb":[]}\n');
  write(join(dir, "listing.json"), JSON.stringify(SETTINGS));
  return dir;
}

/** Example's prices: 4.99 in the USA, 19.99 by hand in Poland, 149.00 in India by the rule. */
export const PRICES: Prices = {
  base: { territory: "USA", price: "4.99" },
  priceLevels: {
    anchor: "POL",
    floor: 0.3,
    keepAbove: 0.9,
    windows: [0.08, 0.15],
    years: { level: 2024, income: 2025 },
  },
  territories: { IND: "149.00", POL: "19.99" },
};

/** `prices`, Example's unless given, as a `prices.json` in a fresh directory; its path. */
export function keptPrices(prices: Prices = PRICES): string {
  const path = join(temporaryDirectory(), "prices.json");
  write(path, `${JSON.stringify(prices, null, 2)}\n`);
  return path;
}

/** A fresh directory whose `eas.json` names `ascAppId` for `eas submit`; its path. */
export function writeEas(ascAppId: string = ASC_APP_ID): string {
  const root = temporaryDirectory();
  write(join(root, "eas.json"), JSON.stringify({ submit: { production: { ios: { ascAppId } } } }));
  return root;
}

/** `PRICES` as the full price of a tie: an in-app purchase's, which an offer is sold beside. */
export const FULL_PRICE: Prices = { ...PRICES, inAppPurchase: "2000000001" };

/** Example's offer: its cheaper price for the same thing, at least 20% under `FULL_PRICE` everywhere. */
export const OFFER: Prices = {
  ...PRICES,
  inAppPurchase: "2000000002",
  fullPrice: { file: "store/pricing/prices.json", minimumDiscount: 0.2 },
  base: { territory: "USA", price: "3.49" },
  territories: { IND: "99.00", POL: "13.99" },
};

/** A fresh app root whose `store/pricing/` holds `full` and the tied `offer`, Example's unless given. */
export function keptOffer(offer: Prices = OFFER, full: Prices = FULL_PRICE): string {
  const root = temporaryDirectory();
  write(join(root, "store/pricing/prices.json"), `${JSON.stringify(full, null, 2)}\n`);
  write(join(root, "store/pricing/offer.json"), `${JSON.stringify(offer, null, 2)}\n`);
  return root;
}
