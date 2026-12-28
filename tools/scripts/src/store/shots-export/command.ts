// `bascripts store shots-export`: renders the app's Board to `store/shots/<locale>/` in Chrome, under
// the pinned Playwright. It refuses before it writes when the Canvas cache is missing or a Board
// drifted, and it names no font: a Board in system fonts needs no network.

import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";

import * as z from "zod/mini";

import { loadSettings, LISTING } from "#src/store/listing/rules.ts";
import { Refusal } from "#src/store/script.ts";
import { pngProblems, sha256Of, type Size, UNIVERSAL } from "#src/store/shots/rules.ts";

import {
  type Browser,
  type Clip,
  FONT_STATUS,
  loadPlaywright,
  type Page,
  PIN,
  PLAYWRIGHT_VERSION,
  renderedFor,
  SHOT_IDS,
} from "./playwright.ts";
import {
  boardDrift,
  copyProblem,
  loadsGoogleFonts,
  loadsStaticFonts,
  type Manifest,
  parseReply,
  previewWidthOf,
  duoMixed,
  shotFiles,
  sizeOf,
} from "./rules.ts";

const BOARDS = "docs/design/boards";
const BOARD = "store/Shots.dc.html";
const SHOTS = "store/shots";
// The new set lands here first, on the repo's own disk, so it replaces store/shots/ in one rename.
const STAGING = ".cache/store-shots";
const REPLACED = ".cache/store-shots-replaced";
const CACHE = ".cache/canvas";
// The Design type's Board runtime: what a Board's `./support.js` is on the Canvas.
const RUNTIME = "artifact-type/dc-runtime.js";
const HOW_TO = "see node_modules/@byarcadia-app/scripts/README.md#the-runtime-cache";
// The viewport takes the Board's `$preview` width, so no shot is cut by it, and is taller than any shot.
const VIEWPORT_HEIGHT = 1500;
// 3x makes 440 × 956 pt 1320 × 2868 px and 669 × 951 pt 2007 × 2853 px. 5244 × 2950 px is no whole
// number of points at 3x, so the universal asset is drawn at 2622 × 1475 pt and shot at 2x.
const SCALES = [3, 2] as const;
type Scale = (typeof SCALES)[number];
const scaleOf = (file: string): Scale => (file.endsWith(`/${UNIVERSAL}`) ? 2 : 3);
/** A rendered Store shot and the size it was drawn at. */
type Shot = { file: string; size: Size };
/** The part of the page a pinned shot fills: `size` in points, at the page's corner. */
function clipOf(file: string, size: Size): Clip {
  const scale = scaleOf(file);
  return { x: 0, y: 0, width: size.width / scale, height: size.height / scale };
}
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
};

const stringsSchema = z.array(z.string());
const addressSchema = z.object({ port: z.number() });
const rectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});
const RENDER_WAIT_MS = 15_000;
// The Board's Google Fonts stylesheet; asked again while it names a kit in place of static files.
const FONT_CSS = "https://fonts.googleapis.com/css2?**";
const FONT_CSS_ATTEMPTS = 5;
const FONT_CSS_RETRY_MS = 250;

/** The cached `list_files` of the Canvas, with the runtime checked against it. */
function readCache(root: string): { manifest: Manifest; runtime: string } {
  const manifestPath = join(root, CACHE, "files.json");
  const runtime = join(root, CACHE, RUNTIME);
  if (!existsSync(manifestPath) || !existsSync(runtime)) {
    throw new Refusal(`the Canvas runtime cache is missing in ${CACHE}/: ${HOW_TO}`);
  }
  const reply = parseReply(readFileSync(manifestPath, "utf8"));
  if (reply === null) {
    throw new Refusal(`${CACHE}/files.json is not a list_files reply: ${HOW_TO}`);
  }
  const problem = copyProblem(reply, RUNTIME, readFileSync(runtime));
  if (problem !== null) {
    throw new Refusal(`${CACHE}/${RUNTIME} ${problem}: ${HOW_TO}`);
  }
  return { manifest: reply.manifest, runtime };
}

/** Serves `boards/` as the Canvas does, with the runtime as every Board's `support.js`. */
async function serveBoards(
  boards: string,
  runtime: string,
): Promise<{ server: Server; origin: string }> {
  const server = createServer((request, response) => {
    let file: string;
    try {
      const path = decodeURIComponent(new URL(request.url ?? "/", "http://board").pathname);
      file = path.endsWith("/support.js") ? runtime : resolve(boards, `.${path}`);
    } catch {
      response.writeHead(400).end();
      return;
    }
    const inside = file === runtime || file.startsWith(boards + sep);
    if (!inside || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  await new Promise<void>((listening) => server.listen(0, "127.0.0.1", listening));
  const { port } = addressSchema.parse(server.address());
  return { server, origin: `http://127.0.0.1:${port}` };
}

/** Renders each Store shot taken at `scale` into `out`, under its path in `store/shots/`; the paths it wrote. */
async function render({
  page,
  url,
  locales,
  out,
  scale,
  webFonts,
}: {
  page: Page;
  url: string;
  locales: string[];
  out: string;
  scale: Scale;
  webFonts: boolean;
}): Promise<Shot[]> {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const refuseOnErrors = (): void => {
    if (errors.length > 0) {
      throw new Refusal(`the Board threw: ${errors.join("; ")}`);
    }
  };
  // A kit sets every glyph a fraction of a pixel off the static files' (see
  // `loadsStaticFonts`). Asked again, the API names the static files, so each run draws the same.
  const fontProblems: string[] = [];
  await page.route(FONT_CSS, async (route) => {
    for (let attempt = 1; attempt <= FONT_CSS_ATTEMPTS; attempt++) {
      // Offline, the font check below names the network.
      const response = await route.fetch().catch(() => null);
      if (response === null) {
        break;
      }
      if (!response.ok()) {
        fontProblems.push(`Google Fonts answered ${response.status()}: run it again later`);
        break;
      }
      const body = await response.text().catch(() => null);
      if (body === null) {
        break;
      }
      if (loadsStaticFonts(body)) {
        await route.fulfill({ response, body });
        return;
      }
      if (attempt === FONT_CSS_ATTEMPTS) {
        fontProblems.push(
          `Google Fonts named a font kit, not its static files, ${FONT_CSS_ATTEMPTS} times in a row: run it again`,
        );
      } else {
        await new Promise((retry) => setTimeout(retry, FONT_CSS_RETRY_MS * attempt));
      }
    }
    await route.abort();
  });
  await page.goto(url, { waitUntil: "networkidle" });
  if (fontProblems.length > 0) {
    throw new Refusal(fontProblems.join("; "));
  }
  try {
    await page.waitForFunction(renderedFor(locales), undefined, { timeout: RENDER_WAIT_MS });
  } catch {
    // A Board missing a locale never gets there: shotFiles below names what it lacks.
  }
  // A web font that fails falls back to another face, which would ship other glyphs without a word.
  // Every face the Board declares must load. A Board in system fonts alone loads none.
  if (webFonts) {
    const fonts = stringsSchema.parse(await page.evaluate(FONT_STATUS));
    if (!fonts.includes("loaded") || fonts.includes("error")) {
      throw new Refusal(
        "a font face of the Board's Google Fonts did not load: the export needs the network",
      );
    }
  }
  refuseOnErrors();
  const plan = shotFiles(stringsSchema.parse(await page.evaluate(SHOT_IDS)), locales);
  if ("problems" in plan) {
    throw new Refusal(`the Board's Store shots do not hold:\n  ${plan.problems.join("\n  ")}`);
  }
  const shots: Shot[] = [];
  for (const file of plan.files.filter((it) => scaleOf(it) === scale)) {
    const path = join(out, file);
    mkdirSync(dirname(path), { recursive: true });
    const id = JSON.stringify(file.slice(0, -".png".length));
    // The clip is the size App Store Connect takes; the pinned shot must fill it exactly. A Duo
    // shot's orientation is the Board's: the rect it draws decides which Duo size is taken.
    const { x, y, width, height } = rectSchema.parse(await page.evaluate(`${PIN}(${id}, true)`));
    const size = sizeOf(file.slice(file.indexOf("/") + 1), {
      width: width * scale,
      height: height * scale,
    });
    const clip = clipOf(file, size);
    shots.push({ file, size });
    if (x !== clip.x || y !== clip.y || width !== clip.width || height !== clip.height) {
      throw new Refusal(
        `${file}: the shot is ${width} × ${height} pt at (${x}, ${y}), not ${clip.width} × ${clip.height} at the page's corner`,
      );
    }
    await page.screenshot({
      path,
      clip,
      animations: "disabled",
      caret: "hide",
      scale: "device",
    });
    await page.evaluate(`${PIN}(${id}, false)`);
  }
  refuseOnErrors();
  return shots;
}

/** Runs the command on the app at `root`. */
export async function main(argv: string[], root: string): Promise<void> {
  try {
    parseArgs({ args: argv.filter((arg) => arg !== "--"), options: {} });
  } catch (error) {
    throw new Refusal(
      `${error instanceof Error ? error.message : String(error)} — usage: bascripts store shots-export`,
    );
  }
  if (process.platform !== "darwin") {
    throw new Refusal("needs macOS: the Store shots draw in SF Pro, which only a Mac resolves");
  }
  const boards = join(root, BOARDS);
  const { manifest, runtime } = readCache(root);
  const board = readFileSync(join(boards, BOARD));
  const drift = boardDrift(manifest, [{ path: BOARD, sha256: sha256Of(board) }]);
  if (drift.length > 0) {
    throw new Refusal(
      `a Board is not the Canvas's: import or publish it (docs/design/README.md), then save list_files again (${HOW_TO})\n  ${drift.join("\n  ")}`,
    );
  }
  const width = previewWidthOf(board.toString("utf8"));
  if (width === null) {
    throw new Refusal(`${BOARD} names no $preview width in its script's data-props`);
  }
  const webFonts = loadsGoogleFonts(board.toString("utf8"));
  const locales = loadSettings(join(root, LISTING)).locales;
  const playwright = loadPlaywright();
  const out = mkdtempSync(join(tmpdir(), "store-shots-"));
  const { server, origin } = await serveBoards(boards, runtime);
  try {
    let browser: Browser;
    try {
      browser = await playwright.chromium.launch();
    } catch (error) {
      const why = error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error);
      throw new Refusal(
        `Chromium does not start (${why}): run \`pnpm dlx playwright@${PLAYWRIGHT_VERSION} install chromium-headless-shell\``,
      );
    }
    const rendered: Shot[] = [];
    try {
      // One page per scale, as a page has one device scale factor.
      for (const scale of SCALES) {
        const page = await browser.newPage({
          viewport: { width, height: VIEWPORT_HEIGHT },
          deviceScaleFactor: scale,
          locale: "en-US",
          timezoneId: "UTC",
        });
        rendered.push(
          ...(await render({ page, url: `${origin}/${BOARD}`, locales, out, scale, webFonts })),
        );
        await page.close();
      }
    } finally {
      await browser.close();
    }
    const problems = [
      ...duoMixed(rendered),
      ...rendered.flatMap(({ file, size }) =>
        pngProblems(readFileSync(join(out, file)), size).map((problem) => `${file}: ${problem}`),
      ),
    ];
    if (problems.length > 0) {
      throw new Refusal(
        `a Store shot is not one App Store Connect takes:\n  ${problems.join("\n  ")}`,
      );
    }
    const shots = join(root, SHOTS);
    const staging = join(root, STAGING);
    const replaced = join(root, REPLACED);
    rmSync(staging, { recursive: true, force: true });
    rmSync(replaced, { recursive: true, force: true });
    cpSync(out, staging, { recursive: true });
    // The old set moves aside, not away: a run killed between the renames still has it here.
    if (existsSync(shots)) {
      renameSync(shots, replaced);
    }
    renameSync(staging, shots);
    rmSync(replaced, { recursive: true, force: true });
    console.log(
      `store shots-export — ${rendered.length} Store shots of ${BOARD} in ${SHOTS}/: ${locales.join(", ")}`,
    );
  } finally {
    server.close();
    rmSync(out, { recursive: true, force: true });
  }
}
