// The app's id in App Store Connect: `--app`, or the one `eas submit` already names in `eas.json`.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

import { Refusal, shownPath } from "./script.ts";

export const EAS_CONFIG = "eas.json";
const easSchema = z.object({
  submit: z.object({
    production: z.object({ ios: z.object({ ascAppId: z.string().check(z.regex(/^\d+$/)) }) }),
  }),
});

/** The app's App Store Connect id: `app` when given, else `eas.json`'s `submit.production.ios.ascAppId` under `root`. */
export function appIdOf(app: string | undefined, root: string): string {
  const config = join(root, EAS_CONFIG);
  if (app !== undefined) {
    if (!/^\d+$/.test(app)) {
      throw new Refusal(`--app is the numeric App Store Connect id, not \`${app}\``);
    }
    return app;
  }
  if (!existsSync(config)) {
    throw new Refusal(`${shownPath(root, config)} is missing; pass --app <id>`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(config, "utf8"));
  } catch (error) {
    throw new Refusal(
      `${shownPath(root, config)} is not JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const parsed = easSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Refusal(
      `${shownPath(root, config)} holds no submit.production.ios.ascAppId; pass --app <id>`,
    );
  }
  return parsed.data.submit.production.ios.ascAppId;
}
