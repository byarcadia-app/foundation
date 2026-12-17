// What the shots export asks of Playwright and of the Board's page: the few calls it makes, the
// pinned module `pnpm dlx` puts on PATH, and the scripts it runs in the page.

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import * as z from "zod/mini";

import { Refusal } from "#src/store/script.ts";

/** The Playwright the export runs under `pnpm dlx`. */
export const PLAYWRIGHT_VERSION = "1.65.1";

/** The part of the page a shot fills. */
export type Clip = { x: number; y: number; width: number; height: number };
export type Shooting = {
  path: string;
  clip: Clip;
  animations: "disabled";
  caret: "hide";
  scale: "device";
};
// What a page's `evaluate` hands back: the JSON its value serialises to, parsed before use.
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
// The few Playwright calls the export makes; the module comes from `pnpm dlx`, not package.json.
type Fetched = { ok(): boolean; status(): number; text(): Promise<string> };
export type Route = {
  fetch(): Promise<Fetched>;
  fulfill(options: { response: Fetched; body: string }): Promise<void>;
  abort(): Promise<void>;
};
export type Page = {
  route(url: string, handler: (route: Route) => Promise<void>): Promise<void>;
  on(event: "pageerror", listener: (error: Error) => void): void;
  goto(url: string, options: { waitUntil: "networkidle" }): Promise<void>;
  waitForFunction(expression: string, arg: undefined, options: { timeout: number }): Promise<void>;
  evaluate(expression: string): Promise<Json>;
  screenshot(options: Shooting): Promise<Uint8Array>;
  close(): Promise<void>;
};
export type Browser = {
  newPage(options: {
    viewport: { width: number; height: number };
    deviceScaleFactor: number;
    locale: string;
    timezoneId: string;
  }): Promise<Page>;
  close(): Promise<void>;
};
export type Playwright = { chromium: { launch(): Promise<Browser> } };

const isPlaywright = (value: unknown): value is Playwright =>
  typeof value === "object" &&
  value !== null &&
  "chromium" in value &&
  typeof value.chromium === "object" &&
  value.chromium !== null &&
  "launch" in value.chromium &&
  typeof value.chromium.launch === "function";

const versionSchema = z.object({ version: z.string() });

/** The pinned Playwright that `pnpm dlx` put on PATH; a refusal when this run is not under it. */
export function loadPlaywright(): Playwright {
  for (const bin of (process.env.PATH ?? "").split(":")) {
    const modules = dirname(bin);
    const manifest = join(modules, "playwright/package.json");
    if (!bin.endsWith(join("node_modules", ".bin")) || !existsSync(manifest)) {
      continue;
    }
    const read = versionSchema.safeParse(JSON.parse(readFileSync(manifest, "utf8")));
    if (read.success && read.data.version === PLAYWRIGHT_VERSION) {
      const loaded: unknown = createRequire(join(modules, "_"))("playwright");
      if (isPlaywright(loaded)) {
        return loaded;
      }
    }
  }
  throw new Refusal(
    `needs Playwright ${PLAYWRIGHT_VERSION}: run it as \`pnpm dlx playwright@${PLAYWRIGHT_VERSION} bascripts store shots-export\``,
  );
}

// Run in the page: true once the runtime has filled a Store shot for each locale.
export const renderedFor = (locales: string[]): string => `(() => {
  const ids = [...document.querySelectorAll("[data-shot]")].map((shot) => shot.dataset.shot);
  return !ids.some((id) => id.includes("{{")) &&
    ${JSON.stringify(locales)}.every((locale) => ids.some((id) => id.startsWith(locale + "/")));
})()`;
// Run in the page: the status of every font face the Board declares once the fonts settle.
export const FONT_STATUS = `document.fonts.ready.then(() => [...document.fonts].map((font) => font.status))`;
export const SHOT_IDS = `[...document.querySelectorAll("[data-shot]")].map((shot) => shot.dataset.shot)`;
// The text above a shot can end on a fraction of a pixel, so the shot is pinned to the page's corner,
// on whole pixels. It settles two frames: shot in the pin's own frame, its composited layers (lifted
// parts, the Lock Screen widget) at times draw a fraction of a pixel apart.
export const PIN = `((id, on) => {
  scrollTo(0, 0);
  if (!document.getElementById("pin")) {
    document.head.insertAdjacentHTML("beforeend", "<style id=pin>[data-pinned]{position:fixed!important;left:0!important;top:0!important;z-index:2147483647!important}</style>");
  }
  const shot = document.querySelector('[data-shot="' + id + '"]');
  shot.toggleAttribute("data-pinned", on);
  return new Promise((settled) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const { x, y, width, height } = shot.getBoundingClientRect();
    settled({ x, y, width, height });
  })));
})`;
