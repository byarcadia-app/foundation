import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  appWith,
  commit,
  directory,
  filesWith,
  git,
  read,
  starterRepository,
  write,
} from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

// The third-party skills, whose examples sell things, are no part of the option.
const ownFiles = [".", ":(exclude).agents"];

/** The Dependabot rule that ignores a new major of `dependency`, and nothing else of it. */
const holdsMajor = (dependency: string): string =>
  `      - dependency-name: "${dependency}"\n        update-types: ["version-update:semver-major"]\n`;

test.each([{ analytics: false }, { analytics: true }])(
  "without the option the app holds no trace of a purchase, with %j",
  (options) => {
    expect(filesWith(appWith(options), "payments|purchase|revenue_?cat|paywall", ownFiles)).toEqual(
      [],
    );
  },
);

test("without any option, the app's Dependabot holds the Node types and no RevenueCat SDK", () => {
  const config = read(appWith({}), ".github/dependabot.yml");

  expect(config).toContain(holdsMajor("@types/node"));
  expect(config).not.toContain("react-native-purchases");
});

test.each(["lifetime", "lifetime-rescue", "subscription", "subscription-rescue"])(
  "with %s, the app's Dependabot holds RevenueCat's SDK and the Node types at their major",
  (payments) => {
    const config = read(appWith({ payments }), ".github/dependabot.yml");

    expect(config).toContain(holdsMajor("react-native-purchases"));
    expect(config).toContain(holdsMajor("@types/node"));
  },
);

test("with it, the app depends on the Package and RevenueCat's SDK", () => {
  const app = appWith({ payments: "lifetime" });

  expect(read(app, "package.json")).toMatch(/"@byarcadia-app\/payments": "\d+\.\d+\.\d+"/);
  expect(read(app, "package.json")).toMatch(/"react-native-purchases": "\d+\.\d+\.\d+"/);
  expect(read(app, "pnpm-workspace.yaml")).toContain(
    '  "@byarcadia-app/payments":\n    skills: false\n',
  );
});

test("with it, the root layout configures RevenueCat and mounts the provider", () => {
  const layout = read(appWith({ payments: "lifetime" }), "src/app/_layout.tsx");

  expect(layout).toContain("\nconfigurePayments();\n\nexport default function RootLayout() {\n");
  expect(layout).toMatch(/<UiProviders>\s+<PaymentsProvider>\s+<DatabaseGate>/);
  expect(layout).toMatch(/<\/DatabaseGate>\s+<\/PaymentsProvider>\s+<\/UiProviders>/);
});

test("with it, a purchase that waits for approval outlives a restart in the app's storage", () => {
  const app = appWith({ analytics: true, payments: "lifetime" });

  expect(read(app, "src/infra/storage/index.ts")).toContain(
    '\n  pendingPurchase: {\n    key: "@daylight-arc/pending-purchase",\n',
  );
  const provider = read(app, "src/providers/payments-provider.tsx");
  expect(provider).toContain('read: () => getStored("pendingPurchase")');
  expect(provider).toContain('setStored("pendingPurchase", purchase);');
});

test("with it, the key has its place in the env, empty", () => {
  const app = appWith({ payments: "lifetime" });

  expect(read(app, ".env.example")).toContain("\nEXPO_PUBLIC_REVENUECAT_KEY=\n");
  expect(read(app, "src/config/env.ts")).toContain("process.env.EXPO_PUBLIC_REVENUECAT_KEY");
});

test("with it, the app's catalogue, lint and Task Router know what it holds", () => {
  const app = appWith({ payments: "lifetime" });

  expect(read(app, ".ai/primitives.json")).toContain('"src/infra/payments"');
  expect(read(app, "oxlint.config.mts")).toContain(
    '"react-native-purchases": "src/infra/payments/"',
  );
  expect(read(app, "AGENTS.md")).toContain("`docs/agents/payments.md`");
});

test("without analytics, an app that sells holds nothing of analytics", () => {
  expect(filesWith(appWith({ payments: "lifetime" }), "analytics|posthog")).toEqual([]);
});

test("with analytics too, each purchase event reaches the app's event registry", () => {
  const app = appWith({ analytics: true, payments: "lifetime" });

  expect(read(app, "src/providers/payments-provider.tsx")).toContain("onTrackEvent: trackPayments");
  const registry = read(app, "src/infra/analytics/registry.ts");
  const handler = read(app, "src/infra/payments/track.ts");
  // The Events table of the `byarcadia-app-payments` skill.
  const events = [
    "paywall_subscription_type_changed",
    "paywall_purchase_package",
    "paywall_purchase_success",
    "paywall_purchase_pending",
    "paywall_purchase_cancelled",
    "paywall_purchase_failed",
    "paywall_close_button_pressed",
    "paywall_terms_pressed",
    "paywall_privacy_pressed",
    "restore_purchases",
    "restore_purchases_success",
    "restore_failed",
  ];
  expect(events.filter((event) => !registry.includes(`\n  ${event}: `))).toEqual([]);
  expect(events.filter((event) => !handler.includes(`case "${event}":`))).toEqual([]);
});

test.each([
  ["lifetime", ["lifetimeOffer"], ["main"]],
  ["lifetime-rescue", ["lifetimeOffer", "rescueLifetimeOffer"], ["main", "rescue"]],
  ["subscription", ["annualOffer", "monthlyOffer"], ["main"]],
  ["subscription-rescue", ["annualOffer", "monthlyOffer", "rescueOffer"], ["main", "rescue"]],
])(
  "the agent docs of an app with %s name its offers and its paywall",
  (payments, offers, variants) => {
    const doc = read(appWith({ payments }), "docs/agents/payments.md");
    const named = (pattern: RegExp): string[] =>
      [...new Set([...doc.matchAll(pattern)].map(([, name = ""]) => name))].toSorted();

    expect(doc).toContain(`\`--payments ${payments}\``);
    expect(named(/`useOfferings\(\)\.(\w+Offer)`/g)).toEqual(offers);
    expect(named(/variant: "(\w+)"/g)).toEqual(variants);
    expect(doc).toContain("\n## The wiring\n");
  },
);

test("an unknown value lists the values, and writes nothing", () => {
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(starterRepository(), { path: app, payments: "credits" });
  }).toThrow(
    '"credits" is no value of --payments: lifetime, lifetime-rescue, subscription or subscription-rescue',
  );
  expect(existsSync(app)).toBe(false);
});

test("a release that holds no payments option is named, and writes nothing", () => {
  const root = starterRepository();
  rmSync(join(root, "tools/new-app/template/payments"), { recursive: true });
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(root, { path: app, payments: "lifetime" });
  }).toThrow(/@byarcadia-app\/ui@0\.25\.0 \(.*\), holds no payments option/);
  expect(existsSync(app)).toBe(false);
});

test("takes the option as the release holds it, not as the checkout does", () => {
  const root = starterRepository();
  write(
    root,
    "tools/new-app/template/payments/src/providers/payments-provider.tsx.template",
    "later\n",
  );
  commit(root, "2026-02-01T00:00:00Z");
  const app = join(directory(), "daylight-arc");

  newApp(root, { path: app, payments: "lifetime" });

  expect(read(app, "src/providers/payments-provider.tsx")).toContain("PaymentsProvider");
});
