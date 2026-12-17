import { act, screen } from "@testing-library/react";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { AcknowledgementsConfig, LicenceScreenProps } from "#src/index.ts";
import { labels, licences, work } from "#test/acknowledgements.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;
type Source = ReturnType<App["ui"]["createAcknowledgements"]>;

const sheet = { closeLabel: "Close", onClose: () => {} };

/** The full list and one licence, the two screens that read the list. */
async function openBoth(app: App, acknowledgements: Source): Promise<void> {
  await app.renderInApp(
    <>
      <app.ui.AcknowledgementsScreen
        {...sheet}
        acknowledgements={acknowledgements}
        title="Acknowledgements"
        labels={labels}
        onOpenLicence={() => {}}
      />
      <app.ui.LicenceScreen
        {...sheet}
        acknowledgements={acknowledgements}
        entry="0"
        labels={labels}
        standardNote={() => "standard"}
      />
    </>,
  );
}

const rows = (): HTMLElement[] => screen.queryAllByRole("button", { name: /·|MIT/ });

describe("acknowledgementsSchema", () => {
  test("parses a list as bascripts licences writes it", async () => {
    const { ui } = await launchApp();

    expect(ui.acknowledgementsSchema.parse(licences)).toEqual(licences);
  });

  test("refuses a work whose text is not in texts", async () => {
    const { ui } = await launchApp();

    const result = ui.acknowledgementsSchema.safeParse({
      works: [work("expo", { text: 1 })],
      texts: ["MIT"],
    });

    expect(result.success).toBe(false);
  });

  test("refuses a work without its holder, and a negative text", async () => {
    const { ui } = await launchApp();
    const { holder: _holder, ...withoutHolder } = work("expo");

    expect(
      ui.acknowledgementsSchema.safeParse({ works: [withoutHolder], texts: ["MIT"] }).success,
    ).toBe(false);
    expect(
      ui.acknowledgementsSchema.safeParse({ works: [work("expo", { text: -1 })], texts: ["MIT"] })
        .success,
    ).toBe(false);
  });
});

describe("createAcknowledgements", () => {
  test("takes an import of licences.json as load, and LicenceScreen an expo-router param as entry", () => {
    // What TypeScript infers for `import("…/licences.json")` with `resolveJsonModule`.
    type LicencesJson = {
      works: {
        name: string;
        versions: string[];
        licence: string;
        holder: string | null;
        text: number;
        standard: boolean;
      }[];
      texts: string[];
    };

    expectTypeOf<() => Promise<LicencesJson>>().toExtend<AcknowledgementsConfig["load"]>();
    // A value of expo-router's `UnknownOutputParams`, or a missing one.
    expectTypeOf<string | string[] | undefined>().toExtend<LicenceScreenProps["entry"]>();
  });

  test("loads the list once, as the first screen opens, for every screen that reads it", async () => {
    const app = await launchApp();
    const load = vi.fn(() => Promise.resolve(licences));
    const acknowledgements = app.ui.createAcknowledgements({ load });

    expect(load).not.toHaveBeenCalled();

    await openBoth(app, acknowledgements);

    expect(load).toHaveBeenCalledOnce();
    expect(rows()).toHaveLength(licences.works.length);
    expect(screen.getByText("The MIT License (MIT)")).toBeTruthy();
  });

  test("reports a load that rejects once, as load, and leaves the screens empty", async () => {
    const app = await launchApp();
    const failure = new Error("Cannot find module licences.json");
    const load = vi.fn(() => Promise.reject(failure));

    await openBoth(app, app.ui.createAcknowledgements({ load, onError: app.errors.onError }));

    expect(app.errors.reported).toEqual([
      { cause: failure, operation: "ui.acknowledgements.load" },
    ]);
    expect(load).toHaveBeenCalledOnce();
    expect(rows()).toEqual([]);
  });

  test("reports a load that throws before it returns", async () => {
    const app = await launchApp();
    const failure = new Error("the import threw");

    await openBoth(
      app,
      app.ui.createAcknowledgements({
        load: () => {
          throw failure;
        },
        onError: app.errors.onError,
      }),
    );

    expect(app.errors.reported).toEqual([
      { cause: failure, operation: "ui.acknowledgements.load" },
    ]);
  });

  test("reports a list the schema refuses, and shows none of it", async () => {
    const app = await launchApp();

    await openBoth(
      app,
      app.ui.createAcknowledgements({
        load: () => Promise.resolve({ works: [{ name: "expo" }], texts: [] }),
        onError: app.errors.onError,
      }),
    );

    expect(app.errors.reported.map(({ operation }) => operation)).toEqual([
      "ui.acknowledgements.load",
    ]);
    expect(rows()).toEqual([]);
  });

  test("rethrows a failed load on a later task without onError", async () => {
    const app = await launchApp();
    const failure = new Error("Cannot find module licences.json");
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      await openBoth(app, app.ui.createAcknowledgements({ load: () => Promise.reject(failure) }));
      expect(() => vi.runOnlyPendingTimers()).toThrow(failure);
    } finally {
      vi.useRealTimers();
    }
  });

  test("rethrows a throw from onError itself on a later task", async () => {
    const app = await launchApp();
    const reporterBug = new Error("the reporter is down");
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      await openBoth(
        app,
        app.ui.createAcknowledgements({
          load: () => Promise.reject(new Error("Cannot find module licences.json")),
          onError: () => {
            throw reporterBug;
          },
        }),
      );
      expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
    } finally {
      vi.useRealTimers();
    }
  });

  test("shows nothing while the list loads, then every work once it settles", async () => {
    const app = await launchApp();
    const settle: { resolve?: (list: typeof licences) => void } = {};
    const pending = new Promise<typeof licences>((resolve) => {
      settle.resolve = resolve;
    });

    await openBoth(app, app.ui.createAcknowledgements({ load: () => pending }));

    expect(rows()).toEqual([]);

    await act(async () => {
      settle.resolve?.(licences);
    });

    expect(rows()).toHaveLength(licences.works.length);
  });
});
