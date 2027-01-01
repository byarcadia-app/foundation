import { act, renderHook } from "@testing-library/react";
import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { z } from "zod";

import { createStorage } from "#src/index.ts";
import { createFakeMMKV } from "#test/fake-mmkv.ts";

const halves = z.object({ morning: z.boolean(), evening: z.boolean() });
const oneHalf = z.object({ isOn: z.boolean(), half: z.enum(["morning", "evening"]) });

/** An app's storage over a fresh instance, as an app declares it: the registry inline. */
function createAppStorage() {
  const mmkv = createFakeMMKV();
  const storage = createStorage(mmkv, {
    hapticsEnabled: { key: "@app/haptics-enabled", schema: z.boolean(), default: true },
    colorScheme: {
      key: "@app/color-scheme",
      schema: z.enum(["light", "dark", "system"]),
      default: "system",
    },
    reminder: {
      key: "@app/reminder",
      schema: z.object({ hour: z.int().min(0).max(23), weekdays: z.array(z.int()) }).nullable(),
      default: null,
    },
    lastBackup: {
      key: "@app/last-backup",
      schema: z.codec(z.iso.datetime(), z.date(), {
        decode: (iso) => new Date(iso),
        encode: (date) => date.toISOString(),
      }),
      default: new Date(0),
    },
    nickname: {
      key: "@app/nickname",
      schema: z.string().refine((name) => name.trim().length > 0),
      default: "friend",
    },
    streak: { key: "@app/streak", schema: z.number(), default: 0 },
    // An earlier release stored one `{ isOn, half }`; this one reads it into two switches.
    goldenHour: {
      key: "@app/golden-hour",
      schema: z.codec(z.union([halves, oneHalf]), halves, {
        decode: (stored) =>
          "half" in stored
            ? {
                morning: stored.isOn && stored.half === "morning",
                evening: stored.isOn && stored.half === "evening",
              }
            : stored,
        encode: (setting) => setting,
      }),
      default: { morning: false, evening: false },
    },
  });

  return { mmkv, ...storage };
}

describe("getStored", () => {
  it("reads an absent key as its entry's default", () => {
    const { getStored } = createAppStorage();

    expect(getStored("colorScheme")).toBe("system");
  });

  it("reads a truncated JSON write as its entry's default", () => {
    const { mmkv, getStored } = createAppStorage();
    mmkv.set("@app/color-scheme", '"da');

    expect(getStored("colorScheme")).toBe("system");
  });

  it("reads a value its codec cannot decode as its entry's default", () => {
    const { mmkv, getStored } = createAppStorage();
    mmkv.set("@app/last-backup", '"not a date"');

    expect(getStored("lastBackup")).toEqual(new Date(0));
  });

  it("reads a value its schema rejects as its entry's default", () => {
    const { mmkv, getStored } = createAppStorage();
    mmkv.set("@app/color-scheme", '"sepia"');

    expect(getStored("colorScheme")).toBe("system");
  });
});

describe("setStored", () => {
  it("writes a value that reads back as written", () => {
    const { getStored, setStored } = createAppStorage();

    setStored("colorScheme", "dark");
    setStored("hapticsEnabled", false);
    setStored("reminder", { hour: 20, weekdays: [1, 3] });

    expect(getStored("colorScheme")).toBe("dark");
    expect(getStored("hapticsEnabled")).toBe(false);
    expect(getStored("reminder")).toEqual({ hour: 20, weekdays: [1, 3] });
  });

  it("writes JSON under the entry's key", () => {
    const { mmkv, setStored } = createAppStorage();

    setStored("colorScheme", "dark");

    expect(mmkv.getString("@app/color-scheme")).toBe('"dark"');
  });

  it("round-trips a Date through a codec", () => {
    const { mmkv, getStored, setStored } = createAppStorage();
    const backedUpAt = new Date("2026-11-09T10:00:00.000Z");

    setStored("lastBackup", backedUpAt);

    expect(getStored("lastBackup")).toEqual(backedUpAt);
    expect(mmkv.getString("@app/last-backup")).toBe('"2026-11-09T10:00:00.000Z"');
  });

  it("reads a value an earlier release stored in the old shape into the new one, under the same key", () => {
    const { mmkv, getStored, setStored } = createAppStorage();
    mmkv.set("@app/golden-hour", JSON.stringify({ isOn: true, half: "evening" }));

    expect(getStored("goldenHour")).toEqual({ morning: false, evening: true });

    setStored("goldenHour", { morning: true, evening: true });

    expect(mmkv.getString("@app/golden-hour")).toBe('{"morning":true,"evening":true}');
  });

  it("throws at the write for a string its refinement rejects, and keeps the old value", () => {
    const { getStored, setStored } = createAppStorage();
    setStored("nickname", "Ada");

    expect(() => {
      setStored("nickname", "   ");
    }).toThrow("does not fit its schema");
    expect(getStored("nickname")).toBe("Ada");
  });

  it("throws at the write for NaN against z.number(), and keeps the old value", () => {
    const { mmkv, getStored, setStored } = createAppStorage();
    setStored("streak", 3);

    expect(() => {
      setStored("streak", Number.NaN);
    }).toThrow("does not fit its schema");
    expect(getStored("streak")).toBe(3);
    expect(mmkv.getString("@app/streak")).toBe("3");
  });

  it("carries the zod error as the cause of a refused write", () => {
    const { setStored } = createAppStorage();

    expect(() => {
      setStored("streak", Number.NaN);
    }).toThrow(
      expect.objectContaining({ cause: expect.objectContaining({ issues: expect.any(Array) }) }),
    );
  });
});

describe("removeStored", () => {
  it("removes a written value, which then reads as its entry's default", () => {
    const { mmkv, getStored, setStored, removeStored } = createAppStorage();
    setStored("colorScheme", "dark");

    removeStored("colorScheme");

    expect(getStored("colorScheme")).toBe("system");
    expect(mmkv.getString("@app/color-scheme")).toBeUndefined();
  });
});

describe("useStored", () => {
  it("agrees with getStored on the default of an absent key", () => {
    const { getStored, useStored } = createAppStorage();

    const { result } = renderHook(() => useStored("hapticsEnabled"));

    expect(result.current[0]).toBe(true);
    expect(getStored("hapticsEnabled")).toBe(true);
  });

  it("agrees with getStored on the default of a value its schema rejects", () => {
    const { mmkv, getStored, useStored } = createAppStorage();
    mmkv.set("@app/haptics-enabled", '"yes"');

    const { result } = renderHook(() => useStored("hapticsEnabled"));

    expect(result.current[0]).toBe(true);
    expect(getStored("hapticsEnabled")).toBe(true);
  });

  it("re-renders with a value written or removed outside React", () => {
    const { setStored, removeStored, useStored } = createAppStorage();
    const { result } = renderHook(() => useStored("colorScheme"));

    act(() => {
      setStored("colorScheme", "dark");
    });
    expect(result.current[0]).toBe("dark");

    act(() => {
      removeStored("colorScheme");
    });
    expect(result.current[0]).toBe("system");
  });

  it("writes through its setter, which getStored then reads", () => {
    const { getStored, useStored } = createAppStorage();
    const { result } = renderHook(() => useStored("hapticsEnabled"));

    act(() => {
      const [isEnabled, setEnabled] = result.current;
      setEnabled(!isEnabled);
    });

    expect(result.current[0]).toBe(false);
    expect(getStored("hapticsEnabled")).toBe(false);
  });

  it("round-trips a Date through its setter", () => {
    const { useStored } = createAppStorage();
    const { result } = renderHook(() => useStored("lastBackup"));
    const backedUpAt = new Date("2026-11-09T10:00:00.000Z");

    act(() => {
      result.current[1](backedUpAt);
    });

    expect(result.current[0]).toEqual(backedUpAt);
  });

  it("throws from its setter for a value the schema refuses, and keeps the old value", () => {
    const { useStored } = createAppStorage();
    const { result } = renderHook(() => useStored("streak"));

    expect(() => {
      result.current[1](Number.NaN);
    }).toThrow("does not fit its schema");
    expect(result.current[0]).toBe(0);
  });

  it("returns the same object on every render while the stored value is unchanged", () => {
    const { setStored, useStored } = createAppStorage();
    setStored("reminder", { hour: 20, weekdays: [1, 3] });
    const { result, rerender } = renderHook(() => useStored("reminder"));
    const [first] = result.current;

    rerender();

    expect(result.current[0]).toBe(first);
  });
});

describe("the registry", () => {
  it("types each read and write by its entry's schema", () => {
    const { getStored, setStored, useStored } = createAppStorage();

    expectTypeOf(getStored("colorScheme")).toEqualTypeOf<"light" | "dark" | "system">();
    expectTypeOf(useStored<"hapticsEnabled">).returns.toEqualTypeOf<
      [value: boolean, setValue: (value: boolean) => void]
    >();
    expectTypeOf(setStored<"colorScheme">).parameters.toEqualTypeOf<
      [name: "colorScheme", value: "light" | "dark" | "system"]
    >();
    // A codec's write takes its output, a Date, not the ISO string it stores.
    expectTypeOf(setStored<"lastBackup">).parameters.toEqualTypeOf<
      [name: "lastBackup", value: Date]
    >();
    expectTypeOf(useStored<"lastBackup">).returns.toEqualTypeOf<
      [value: Date, setValue: (value: Date) => void]
    >();
    expectTypeOf(getStored).toBeCallableWith("hapticsEnabled");
    // @ts-expect-error: no entry is named "fontSize".
    expectTypeOf(getStored).toBeCallableWith("fontSize");
  });

  it("does not type-check a default its entry's schema would reject", () => {
    expect(() =>
      createStorage(createFakeMMKV(), {
        // @ts-expect-error: the default of a boolean entry must be a boolean.
        hapticsEnabled: { key: "@app/haptics-enabled", schema: z.boolean(), default: "on" },
      }),
    ).not.toThrow();
  });
});
