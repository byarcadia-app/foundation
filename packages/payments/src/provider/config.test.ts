import type Purchases from "react-native-purchases";
import { describe, expectTypeOf, it } from "vite-plus/test";

import type { FakePurchases } from "#src/testing/index.ts";

import type { PaymentsConfig, PaymentsPurchases } from "./config.ts";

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
