import { act, renderHook } from "@testing-library/react";
import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { z } from "zod";

import { createFakeMMKV } from "#test/fake-mmkv.ts";

import { createStorage } from "./index.ts";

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
    expectTypeOf(setStored).toBeCallableWith("colorScheme", "dark");
    // @ts-expect-error: "sepia" is not one of the schema's values.
    expectTypeOf(setStored).toBeCallableWith("colorScheme", "sepia");
    expectTypeOf(getStored).toBeCallableWith("hapticsEnabled");
    // @ts-expect-error: no entry is named "fontSize".
    expectTypeOf(getStored).toBeCallableWith("fontSize");
  });

  it("refuses a default its entry's schema would reject", () => {
    createStorage(createFakeMMKV(), {
      // @ts-expect-error: the default of a boolean entry must be a boolean.
      hapticsEnabled: { key: "@app/haptics-enabled", schema: z.boolean(), default: "on" },
    });
  });
});
