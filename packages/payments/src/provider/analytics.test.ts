import type { Analytics, EventRegistry, PropRegistry } from "@byarcadia-app/analytics";
import { describe, expectTypeOf, it } from "vite-plus/test";

import { usePurchaseFlow } from "#src/purchase-flow/use-purchase-flow.ts";

import type { PaymentsConfig } from "./config.ts";

/** The sources an app restores from beyond the two paywalls. */
type AppRestoreSource = "settings";

const plan = { type: { kind: "oneOf", values: ["monthly", "annual"] } } as const;
const purchase = {
  type: { kind: "oneOf", values: ["monthly", "annual", "lifetime", "rescue", "rescue_lifetime"] },
  is_rescue_offer: { kind: "boolean" },
} as const;
const screen = { is_rescue_offer: { kind: "boolean" } } as const;
const restore = {
  source: { kind: "oneOf", values: ["paywall", "rescue_paywall", "settings"] },
} as const;

// An app's registry with each event of `PaymentsEventMap`, every prop required and each `oneOf` closed.
const events = {
  paywall_subscription_type_changed: plan,
  paywall_purchase_package: purchase,
  paywall_purchase_success: purchase,
  paywall_purchase_pending: purchase,
  paywall_purchase_cancelled: purchase,
  paywall_purchase_failed: purchase,
  paywall_close_button_pressed: screen,
  paywall_terms_pressed: screen,
  paywall_privacy_pressed: screen,
  restore_purchases: restore,
  restore_purchases_success: restore,
  restore_failed: restore,
} as const satisfies EventRegistry;

type Track = Analytics<typeof events, PropRegistry>["track"];
type OnTrackEvent = NonNullable<
  NonNullable<PaymentsConfig<AppRestoreSource>["callbacks"]>["onTrackEvent"]
>;

const track: Track = () => {};

// The type check proves it: each event reaches `track` as it arrives, with no guard and no added value.
const trackPayments: OnTrackEvent = (name, params) => {
  switch (name) {
    case "paywall_subscription_type_changed":
      track(name, params);
      break;
    case "paywall_purchase_package":
      track(name, params);
      break;
    case "paywall_purchase_success":
      track(name, params);
      break;
    case "paywall_purchase_pending":
      track(name, params);
      break;
    case "paywall_purchase_cancelled":
      track(name, params);
      break;
    case "paywall_purchase_failed":
      track(name, params);
      break;
    case "paywall_close_button_pressed":
      track(name, params);
      break;
    case "paywall_terms_pressed":
      track(name, params);
      break;
    case "paywall_privacy_pressed":
      track(name, params);
      break;
    case "restore_purchases":
      track(name, params);
      break;
    case "restore_purchases_success":
      track(name, params);
      break;
    case "restore_failed":
      track(name, params);
      break;
  }
};

// A registry whose `oneOf` lists only the subscription plans.
const subscriptionsOnly = {
  ...events,
  paywall_purchase_success: {
    type: { kind: "oneOf", values: ["monthly", "annual", "rescue"] },
    is_rescue_offer: { kind: "boolean" },
  },
} as const satisfies EventRegistry;

const trackSubscriptionsOnly: Analytics<typeof subscriptionsOnly, PropRegistry>["track"] = () => {};

// The type check proves it: such a registry refuses the purchase event of a Lifetime unlock.
const trackWithoutLifetime: OnTrackEvent = (name, params) => {
  if (name === "paywall_purchase_success") {
    // @ts-expect-error: "lifetime" and "rescue_lifetime" are not in the registry's `oneOf`.
    trackSubscriptionsOnly(name, params);
  }
};

// The type check proves these: a restore names the app's union and takes a source only from it.
const useSettingsRestore = () => usePurchaseFlow<AppRestoreSource>("settings");
const useUnnamedRestore = () =>
  // @ts-expect-error: a call that names no union takes no source.
  usePurchaseFlow("settings");
const useMisspelledRestore = () =>
  // @ts-expect-error: "setings" is not one of the app's sources.
  usePurchaseFlow<AppRestoreSource>("setings");

describe("PaymentsEvent with an @byarcadia-app/analytics registry", () => {
  it("passes every event to track as it arrives", () => {
    expectTypeOf(trackPayments).toBeFunction();
  });

  it("needs lifetime and rescue_lifetime in the registry's oneOf of the purchase type", () => {
    expectTypeOf(trackWithoutLifetime).toBeFunction();
  });

  it("restores only from a source of the union the call names", () => {
    expectTypeOf(useSettingsRestore).toBeFunction();
    expectTypeOf(useUnnamedRestore).toBeFunction();
    expectTypeOf(useMisspelledRestore).toBeFunction();
  });
});
