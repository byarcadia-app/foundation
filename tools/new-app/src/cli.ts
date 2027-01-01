import { parseArgs } from "node:util";

import { runCli } from "@byarcadia-app/tool-shared/command";

import { newApp } from "./new-app.ts";
import type { Options } from "./new-app.ts";
import { paymentsModels } from "./options.ts";
import { runner } from "./process.ts";
import { describe } from "./release.ts";
import { setUp, setupSteps } from "./setup.ts";

/** Where the dev puts the PostHog key, which the command never asks for. */
function analyticsNotice(app: string): string {
  return [
    `Analytics stays off until the app has its PostHog project key:`,
    `  ${app}/.env.local: EXPO_PUBLIC_POSTHOG_API_KEY, as .env.example names it`,
    `  each EAS environment that eas.json builds in: the same variable`,
    `It sends to https://eu.i.posthog.com, which src/infra/analytics/index.ts sets.`,
  ].join("\n");
}

/** Where the dev puts the RevenueCat key, and finds what to create for it. */
function paymentsNotice(app: string): string {
  return [
    `The app sells nothing until it has its RevenueCat key and its products:`,
    `  ${app}/.env.local: EXPO_PUBLIC_REVENUECAT_KEY, as .env.example names it`,
    `  the EAS environments: the same variable, a Test Store key in development and the public one in production`,
    `  ${app}/docs/agents/payments.md: the products and the offerings to create`,
  ].join("\n");
}

/** The build that signs the extension, which only the dev can start. */
function widgetsNotice(app: string): string {
  return [
    `The app draws outside itself through a widget extension, which the first build for a device signs:`,
    `  \`pnpm dlx eas-cli build --platform ios\` in your own terminal, signed in to Apple: it registers`,
    `  the extension's bundle id and the app group of each variant you build`,
    `  ${app}/docs/agents/widgets.md: what holds for a layout, and the examples to replace`,
  ].join("\n");
}

/** The container only the dev can register, and the doc of the screens that turn the copies on. */
function backupNotice(app: string, bundleId: string): string {
  return [
    `The app saves no copy of its data to iCloud until a screen you draw turns it on:`,
    `  ${app}/docs/agents/backup.md: the screens to draw, and what to test on an iPhone`,
    `  \`pnpm dlx eas-cli build --platform ios\` in your own terminal, signed in to Apple: it registers`,
    `  the iCloud container of each variant you build, iCloud.${bundleId} for production`,
  ].join("\n");
}

/** One path and the options, or `undefined` for any other list. */
function parse(args: string[]): Options | undefined {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        name: { type: "string" },
        "bundle-id": { type: "string" },
        analytics: { type: "boolean" },
        payments: { type: "string" },
        widgets: { type: "boolean" },
        "live-activity": { type: "boolean" },
        backup: { type: "boolean" },
      },
    });
    const [path] = positionals;
    return positionals.length === 1 && path !== undefined
      ? {
          path,
          name: values.name,
          bundleId: values["bundle-id"],
          analytics: values.analytics,
          payments: values.payments,
          widgets: values.widgets,
          liveActivity: values["live-activity"],
          backup: values.backup,
        }
      : undefined;
  } catch {
    return undefined;
  }
}

function run(options: Options): number {
  const root = process.cwd();
  const { app, identity, release } = newApp(root, options);
  console.log(
    `${app}: ${identity.name} (${identity.bundleId}), from the Starter of the release ${describe(release)}.`,
  );
  const analytics = options.analytics === true;
  const left = setUp(app, setupSteps({ analytics }), runner(root));
  if (analytics) {
    console.log(analyticsNotice(app));
  }
  if (options.payments !== undefined) {
    console.log(paymentsNotice(app));
  }
  if (options.widgets === true || options.liveActivity === true) {
    console.log(widgetsNotice(app));
  }
  if (options.backup === true) {
    console.log(backupNotice(app, identity.bundleId));
  }
  if (left.length === 0) {
    console.log(`${app} is ready.`);
    return 0;
  }
  console.error(`The app is made, but these did not finish. Run each again:`);
  for (const command of left) {
    console.error(`  cd ${JSON.stringify(app)} && ${command}`);
  }
  return 1;
}

runCli({
  usage: `Usage: pnpm new-app <path> [--name <display name>] [--bundle-id <id>] [--analytics] [--payments ${paymentsModels.join("|")}] [--widgets] [--live-activity] [--backup]`,
  parse,
  run,
  errorPrefix: "new-app: ",
});
