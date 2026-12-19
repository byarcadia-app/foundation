import type Purchases from "react-native-purchases";
import { describe, expectTypeOf, it } from "vite-plus/test";

import type { PaymentsConfig, PaymentsPurchases } from "#src/provider/config.ts";
import type { FakePurchases } from "#src/testing/index.ts";

import type { PaymentsEvent, PaymentsEventMap, PaymentsEventParams } from "./events.ts";

type OnTrackEvent = NonNullable<
  NonNullable<PaymentsConfig<"settings">["callbacks"]>["onTrackEvent"]
>;

// The type check proves these: the handler fits `OnTrackEvent`, and each branch sees narrowed params.
const narrowingHandler: OnTrackEvent = (name, params) => {
  if (name === "restore_failed") {
    expectTypeOf(params).toEqualTypeOf<{ source: "paywall" | "rescue_paywall" | "settings" }>();
  }

  if (name === "paywall_purchase_failed") {
    expectTypeOf(params).toEqualTypeOf<
      | { type: "monthly" | "annual" | "lifetime"; is_rescue_offer: false }
      | { type: "rescue" | "rescue_lifetime"; is_rescue_offer: true }
    >();
  }

  if (name === "paywall_subscription_type_changed") {
    expectTypeOf(params).toEqualTypeOf<{ type: "monthly" | "annual" }>();
  }

  if (name === "paywall_terms_pressed") {
    expectTypeOf(params).toEqualTypeOf<{ is_rescue_offer: boolean }>();
  }
};

const plainHandler = (_name: string, _params?: PaymentsEventParams) => {};

describe("PaymentsEventMap", () => {
  it("narrows a handler's params by the event name", () => {
    expectTypeOf(narrowingHandler).toBeFunction();
  });

  it("takes a handler written against plain names and flat params", () => {
    expectTypeOf(plainHandler).toExtend<OnTrackEvent>();
  });

  it("hands every event's params as flat values", () => {
    expectTypeOf<PaymentsEventMap[keyof PaymentsEventMap]>().toExtend<PaymentsEventParams>();
  });

  it("refuses an event this Package does not track, or one without its params", () => {
    expectTypeOf<["paywall_opened"]>().not.toExtend<PaymentsEvent>();
    expectTypeOf<["restore_failed"]>().not.toExtend<PaymentsEvent>();
    expectTypeOf<
      ["paywall_purchase_failed", { is_rescue_offer: true }]
    >().not.toExtend<PaymentsEvent>();
  });

  it("names a Lifetime unlock of either offering, and nothing else, in the purchase events", () => {
    expectTypeOf<
      ["paywall_purchase_success", { type: "lifetime"; is_rescue_offer: false }]
    >().toExtend<PaymentsEvent>();
    expectTypeOf<
      ["paywall_purchase_success", { type: "rescue_lifetime"; is_rescue_offer: true }]
    >().toExtend<PaymentsEvent>();
    expectTypeOf<
      ["paywall_purchase_success", { type: "lifetime"; is_rescue_offer: true }]
    >().not.toExtend<PaymentsEvent>();
    expectTypeOf<
      ["paywall_purchase_success", { type: "rescue_lifetime"; is_rescue_offer: false }]
    >().not.toExtend<PaymentsEvent>();
    expectTypeOf<
      ["paywall_subscription_type_changed", { type: "lifetime" }]
    >().not.toExtend<PaymentsEvent>();
  });

  it("restores from the paywalls and from the sources the app names", () => {
    expectTypeOf<["restore_failed", { source: "paywall" }]>().toExtend<PaymentsEvent>();
    expectTypeOf<["restore_failed", { source: "settings" }]>().not.toExtend<PaymentsEvent>();
    expectTypeOf<["restore_failed", { source: "settings" }]>().toExtend<
      PaymentsEvent<"settings">
    >();
  });
});

describe("PaymentsPurchases", () => {
  it("fits the class the app configured, and the fake of a test", () => {
    expectTypeOf<typeof Purchases>().toExtend<PaymentsPurchases>();
    expectTypeOf<FakePurchases>().toExtend<PaymentsPurchases>();
  });

  it("leaves configure and setLogLevel to the app", () => {
    expectTypeOf<PaymentsPurchases>().not.toHaveProperty("configure");
    expectTypeOf<PaymentsPurchases>().not.toHaveProperty("setLogLevel");
    expectTypeOf<{
      configure: (config: { apiKey: string }) => void;
    }>().not.toExtend<PaymentsPurchases>();
  });

  it("is a required prop of the provider", () => {
    expectTypeOf<PaymentsConfig["purchases"]>().toEqualTypeOf<PaymentsPurchases>();
  });
});
