import { act, waitFor } from "@testing-library/react";
import type { CustomerInfo, PurchasesEntitlementInfo } from "react-native-purchases";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { usePurchaseFlow } from "#src/purchase-flow/use-purchase-flow.ts";
import {
  annualPackage,
  customerInfo,
  entitlement,
  lifetimeEntitlement,
  lifetimePackage,
  monthlyPackage,
  PURCHASES_ERROR_CODE,
  purchaseResult,
  purchasesError,
} from "#src/testing/index.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";
import { purchases, resetSpiedPurchases } from "#test/spied-purchases.ts";

import type { PendingPurchase, PendingPurchaseStorage } from "./pending-purchase.ts";
import { usePayments } from "./use-payments.ts";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const ASKED_AT = Date.parse("2026-09-01T10:00:00.000Z");

const iso = (sinceAsk: number) => new Date(ASKED_AT + sinceAsk).toISOString();

const boughtAt = (sinceAsk: number, originally = sinceAsk) => ({
  latestPurchaseDate: iso(sinceAsk),
  originalPurchaseDate: iso(originally),
  expirationDate: iso(sinceAsk + 30 * DAY),
});

/** The Lifetime unlock, bought `sinceAsk` after the person asked for it. */
const lifetime = (sinceAsk: number) => ({
  ...lifetimeEntitlement,
  latestPurchaseDate: iso(sinceAsk),
  originalPurchaseDate: iso(sinceAsk),
});

/** A monthly plan whose period starts `sinceAsk` after the ask, first bought at `originally`. */
const monthly = (sinceAsk: number, originally?: number) =>
  entitlement({ productIdentifier: "monthly", ...boughtAt(sinceAsk, originally) });

/** What a person owns whose entitlement comes from `active`, with the product of `other` beside it. */
const owning = (
  active: PurchasesEntitlementInfo,
  other: PurchasesEntitlementInfo,
): CustomerInfo => {
  const info = customerInfo([active]);
  const second = customerInfo([other]);

  return {
    ...info,
    activeSubscriptions: [...info.activeSubscriptions, ...second.activeSubscriptions],
    allPurchaseDates: { ...info.allPurchaseDates, ...second.allPurchaseDates },
    nonSubscriptionTransactions: [
      ...info.nonSubscriptionTransactions,
      ...second.nonSubscriptionTransactions,
    ],
    subscriptionsByProductIdentifier: {
      ...info.subscriptionsByProductIdentifier,
      ...second.subscriptionsByProductIdentifier,
    },
  };
};

/** The customer info of a person whose subscription has ended: named still, and granting nothing. */
const ended = (last: PurchasesEntitlementInfo): CustomerInfo => ({
  ...customerInfo([{ ...last, isActive: false }]),
  entitlements: customerInfo().entitlements,
  activeSubscriptions: [],
});

/** The package of `plan`, whose product id on Google Play ends with the base plan. */
const playPackage = (plan: string) => {
  const pack = annualPackage();
  return { ...pack, product: { ...pack.product, identifier: `pro:${plan}` } };
};

/** The subscription `pro` on `plan`, whose customer info names the plan beside the product. */
const onPlan = (plan: string, sinceAsk: number) => {
  const dates = boughtAt(sinceAsk, -29 * DAY);
  const info = customerInfo([
    entitlement({ productIdentifier: "pro", productPlanIdentifier: plan, ...dates }),
  ]);
  return { ...info, allPurchaseDates: { [`pro:${plan}`]: dates.latestPurchaseDate } };
};

/** The app's storage, which outlives a restart. */
function createStorage(stored: PendingPurchase | null = null) {
  const storage = {
    stored,
    read: () => storage.stored,
    write: (purchase: PendingPurchase | null) => {
      storage.stored = purchase;
    },
  };

  return storage;
}

/** Starts the app on `info`, the first customer info it gets; `null` when that read fails. */
async function openApp({
  info = customerInfo(),
  storage,
  callbacks,
}: {
  info?: CustomerInfo | null;
  storage?: PendingPurchaseStorage;
  callbacks?: ProviderProps["callbacks"];
} = {}) {
  const onPurchaseApproved = vi.fn();
  const onError = vi.fn();
  if (info === null) {
    vi.mocked(purchases.getCustomerInfo).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.NETWORK_ERROR),
    );
  } else {
    vi.mocked(purchases.getCustomerInfo).mockResolvedValue(info);
  }
  const rendered = renderInPayments(
    () => ({ payments: usePayments(), flow: usePurchaseFlow<"settings">("settings") }),
    {
      ...(storage === undefined ? {} : { pendingPurchaseStorage: storage }),
      callbacks: { onPurchaseApproved, onError, ...callbacks },
    },
  );
  await waitFor(() => {
    const { isCustomerInfoLoaded, customerInfoError } = rendered.result.current.payments;
    expect(isCustomerInfoLoaded || customerInfoError !== null).toBe(true);
  });

  const flow = () => rendered.result.current.flow;

  return {
    onPurchaseApproved,
    onError,
    payments: () => rendered.result.current.payments,
    emit: (next: CustomerInfo) => act(() => purchases.emitCustomerInfo(next)),
    purchase: (pack: ReturnType<typeof lifetimePackage>) => flow().purchase(pack, "lifetime"),
    /** Asks for `pack`, which the store holds for approval. */
    ask: async (pack = lifetimePackage()) => {
      vi.mocked(purchases.purchasePackage).mockRejectedValueOnce(
        purchasesError(PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR),
      );
      let outcome;
      await act(async () => {
        outcome = await flow().purchase(pack, "lifetime");
      });
      expect(outcome).toBe("pending");
    },
    /** Buys `pack`; the SDK's listener hears of it before the purchase resolves. */
    buy: async (pack: ReturnType<typeof lifetimePackage>, next: CustomerInfo) => {
      vi.mocked(purchases.purchasePackage).mockImplementationOnce(() => {
        purchases.emitCustomerInfo(next);
        return Promise.resolve(purchaseResult(next, pack));
      });
      let outcome;
      await act(async () => {
        outcome = await flow().purchase(pack, "lifetime");
      });
      return outcome;
    },
    /** Restores; the SDK's listener hears of it before the restore resolves. */
    restore: async (next: CustomerInfo) => {
      vi.mocked(purchases.restorePurchases).mockImplementationOnce(() => {
        purchases.emitCustomerInfo(next);
        return Promise.resolve(next);
      });
      let outcome;
      await act(async () => {
        outcome = await flow().restore();
      });
      return outcome;
    },
    close: () => {
      rendered.unmount();
      resetSpiedPurchases();
    },
  };
}

/** Asks for `pack` and closes the app before the store hears from the parent. */
async function askAndClose(storage: PendingPurchaseStorage, pack = lifetimePackage()) {
  const app = await openApp({ storage });
  await app.ask(pack);
  app.close();
}

const setClock = (sinceAsk: number) => vi.setSystemTime(ASKED_AT + sinceAsk);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: ASKED_AT });
});

describe("an approval after a restart", () => {
  it("stores the product and the time of the ask, and gives the notice once", async () => {
    const storage = createStorage();
    await askAndClose(storage);
    expect(storage.stored).toEqual({ productIdentifier: "lifetime", askedAt: ASKED_AT });

    setClock(DAY);
    const approved = customerInfo([lifetime(DAY)]);
    const second = await openApp({ storage, info: approved });
    expect(second.onPurchaseApproved).toHaveBeenCalledOnce();
    expect(storage.stored).toBeNull();
    second.emit(approved);
    expect(second.onPurchaseApproved).toHaveBeenCalledOnce();
    second.close();

    const third = await openApp({ storage, info: approved });
    expect(third.onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("outlives a cached first customer info without the purchase", async () => {
    const storage = createStorage();
    await askAndClose(storage);

    const app = await openApp({ storage, info: customerInfo() });
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
    expect(storage.stored).not.toBeNull();

    app.emit(customerInfo([lifetime(DAY)]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("gives the notice when the app opens long after the approval", async () => {
    const storage = createStorage();
    await askAndClose(storage);

    setClock(90 * DAY);
    const app = await openApp({ storage, info: customerInfo([lifetime(2 * DAY)]) });

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("gives no notice for a purchase that waited in memory alone, with no storage given", async () => {
    const first = await openApp();
    await first.ask();
    first.close();

    const second = await openApp({ info: customerInfo([lifetime(DAY)]) });

    expect(second.onPurchaseApproved).not.toHaveBeenCalled();
    expect(second.onError).not.toHaveBeenCalled();
  });

  it("gives the notice with no storage given while the app stays open", async () => {
    const app = await openApp();
    await app.ask();

    app.emit(customerInfo([lifetime(DAY)]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
    expect(app.onError).not.toHaveBeenCalled();
  });
});

describe("the purchase date of an approval", () => {
  it.each([
    ["the ask", 0],
    ["the ask, on a phone whose clock runs ahead", -10 * MINUTE],
    ["the approval", 2 * DAY],
    ["the last moment of the window", 7 * DAY],
  ])("counts when it is that of %s", async (_name, sinceAsk) => {
    const app = await openApp();
    await app.ask();

    app.emit(customerInfo([lifetime(sinceAsk)]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("never counts after the window: a refusal, then a purchase made elsewhere", async () => {
    const storage = createStorage();
    await askAndClose(storage);

    setClock(8 * DAY);
    const app = await openApp({ storage, info: customerInfo([lifetime(7 * DAY + MINUTE)]) });

    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("never counts when another plan carried it over: a refusal, then a change of plan", async () => {
    const storage = createStorage();
    await askAndClose(storage, annualPackage());

    // Monthly bought within the window, and changed to the plan of the ask after it.
    setClock(21 * DAY);
    const first = monthly(2 * DAY);
    const app = await openApp({
      storage,
      info: owning(entitlement(boughtAt(20 * DAY, 2 * DAY)), { ...first, isActive: false }),
    });

    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("never counts from before the ask: an unlock bought earlier and named again", async () => {
    const app = await openApp();
    await app.ask();

    app.emit(customerInfo([lifetime(-DAY)]));

    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });
});

describe("a subscriber who asks for a Lifetime unlock", () => {
  it("hears nothing before the approval, even when the subscription renews", async () => {
    const app = await openApp({ info: customerInfo([monthly(-29 * DAY)]) });
    await app.ask();

    app.emit(customerInfo([monthly(-29 * DAY)]));
    app.emit(customerInfo([monthly(DAY, -29 * DAY)]));
    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();

    // The entitlement may still name the subscription beside the unlock.
    app.emit(owning(monthly(DAY, -29 * DAY), lifetime(2 * DAY)));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });
});

describe("a renewal", () => {
  it.each([
    ["an active subscription", customerInfo([monthly(-29 * DAY)])],
    [
      "a subscription whose payment the store retries",
      ended({ ...monthly(-35 * DAY), billingIssueDetectedAt: iso(-5 * DAY) }),
    ],
  ])("never passes as an approval of %s", async (_name, info) => {
    const app = await openApp({ info });
    await app.ask(monthlyPackage());

    app.emit(customerInfo([monthly(DAY, -29 * DAY)]));

    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("never passes as an approval when the first customer info comes after the ask", async () => {
    const app = await openApp({ info: null });
    await app.ask(monthlyPackage());

    app.emit(customerInfo([monthly(-29 * DAY)]));
    app.emit(customerInfo([monthly(DAY, -29 * DAY)]));

    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("leaves the notice of an approval that came before it", async () => {
    const storage = createStorage();
    await askAndClose(storage, monthlyPackage());

    setClock(40 * DAY);
    const app = await openApp({ storage, info: customerInfo([monthly(31 * DAY, DAY)]) });

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });
});

describe("an approved subscription", () => {
  it("gives the notice to a person who had it before, and let it end", async () => {
    const app = await openApp({ info: ended(monthly(-90 * DAY)) });
    await app.ask(monthlyPackage());

    app.emit(customerInfo([monthly(DAY, -90 * DAY)]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("gives the notice to a subscriber who asked for another plan", async () => {
    const app = await openApp({ info: customerInfo([monthly(-10 * DAY)]) });
    await app.ask(annualPackage());

    // The new plan keeps the original date of the one it replaces.
    app.emit(customerInfo([entitlement(boughtAt(DAY, -10 * DAY))]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("waits until the entitlement is active", async () => {
    const app = await openApp();
    await app.ask();

    app.emit({ ...customerInfo([lifetime(DAY)]), entitlements: customerInfo().entitlements });
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();

    app.emit(customerInfo([lifetime(DAY)]));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });
});

describe("a base plan of Google Play", () => {
  it("gives the notice for the plan the person asked for, and not for the one they have", async () => {
    const app = await openApp({ info: onPlan("monthly", -29 * DAY) });
    await app.ask(playPackage("annual"));

    app.emit(onPlan("monthly", DAY));
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();

    app.emit(onPlan("annual", 2 * DAY));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("never takes a renewal of the plan for its approval", async () => {
    const app = await openApp({ info: onPlan("monthly", -29 * DAY) });
    await app.ask(playPackage("monthly"));

    app.emit(onPlan("monthly", DAY));

    expect(app.payments().isPro).toBe(true);
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });
});

describe("the end of the wait", () => {
  it("comes silently when the person buys the product after a refusal", async () => {
    const storage = createStorage();
    const app = await openApp({ storage });
    await app.ask();

    setClock(DAY);
    const bought = customerInfo([lifetime(DAY)]);
    expect(await app.buy(lifetimePackage(), bought)).toBe("purchased");
    app.emit(bought);

    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
    expect(storage.stored).toBeNull();
  });

  it("comes silently when a restore brings the product", async () => {
    const storage = createStorage();
    const app = await openApp({ storage });
    await app.ask();

    const approved = customerInfo([lifetime(DAY)]);
    expect(await app.restore(approved)).toBe("restored");
    app.emit(approved);

    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
    expect(storage.stored).toBeNull();
  });

  it("does not come with a restore of another product", async () => {
    const storage = createStorage();
    const app = await openApp({ storage });
    await app.ask();

    expect(await app.restore(customerInfo([monthly(-10 * DAY)]))).toBe("restored");
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
    expect(storage.stored).not.toBeNull();

    app.emit(owning(monthly(-10 * DAY), lifetime(DAY)));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("does not come with a purchase of another product", async () => {
    const app = await openApp();
    await app.ask();

    expect(await app.buy(monthlyPackage(), customerInfo([monthly(MINUTE)]))).toBe("purchased");
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();

    app.emit(owning(monthly(MINUTE), lifetime(DAY)));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("comes when another purchase waits in its place", async () => {
    const storage = createStorage();
    const app = await openApp({ storage });
    await app.ask(lifetimePackage());
    await app.ask(annualPackage());
    expect(storage.stored).toMatchObject({ productIdentifier: "annual" });

    app.emit(customerInfo([lifetime(DAY)]));
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();

    app.emit(customerInfo([entitlement(boughtAt(DAY))]));
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("gives the notice of an approval that arrives during a purchase the person cancels", async () => {
    const app = await openApp();
    await app.ask();
    vi.mocked(purchases.purchasePackage).mockRejectedValueOnce(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    let outcome;
    await act(async () => {
      const running = app.purchase(monthlyPackage());
      purchases.emitCustomerInfo(customerInfo([lifetime(DAY)]));
      expect(app.onPurchaseApproved).not.toHaveBeenCalled();
      outcome = await running;
    });

    expect(outcome).toBe("cancelled");
    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });
});

describe("a pendingPurchaseStorage that throws", () => {
  const appBug = new Error("the app's own bug");
  const throws = () => {
    throw appBug;
  };

  it("reports the write as purchaseApproved, and waits in memory", async () => {
    const app = await openApp({ storage: { read: () => null, write: throws } });
    await app.ask();
    expect(app.onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "purchaseApproved" });

    app.emit(customerInfo([lifetime(DAY)]));

    expect(app.onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("reports the read once, and keeps the entitlement", async () => {
    const app = await openApp({
      storage: { read: throws, write: () => {} },
      info: customerInfo([lifetime(DAY)]),
    });
    app.emit(customerInfo([lifetime(DAY)]));

    expect(app.payments().isPro).toBe(true);
    expect(app.onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "purchaseApproved" });
    expect(app.onPurchaseApproved).not.toHaveBeenCalled();
  });
});
