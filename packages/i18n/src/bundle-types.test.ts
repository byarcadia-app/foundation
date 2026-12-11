import { describe, expectTypeOf, it } from "vite-plus/test";

import type { HasPluralForms, SameKeys } from "./bundle-types.ts";

const en = {
  title: "Title",
  items_one: "{{count}} item",
  items_other: "{{count}} items",
  settings: { language: "Language", days_one: "a day", days_other: "days" },
} as const;

const pl = {
  title: "Tytuł",
  items_one: "{{count}} rzecz",
  items_few: "{{count}} rzeczy",
  items_many: "{{count}} rzeczy",
  items_other: "{{count}} rzeczy",
  settings: {
    language: "Język",
    days_one: "dzień",
    days_few: "dni",
    days_many: "dni",
    days_other: "dni",
  },
} as const;

describe("SameKeys", () => {
  it("holds for a matching pair, plural suffixes aside", () => {
    expectTypeOf<SameKeys<typeof en, typeof pl>>().toEqualTypeOf<true>();
  });

  it("fails for a missing key", () => {
    const { title: _title, ...missing } = pl;
    expectTypeOf<SameKeys<typeof en, typeof missing>>().toEqualTypeOf<false>();
  });

  it("fails for a missing nested key", () => {
    const nested = { ...pl, settings: { days_other: "dni" } } as const;
    expectTypeOf<SameKeys<typeof en, typeof nested>>().toEqualTypeOf<false>();
  });

  it("fails for an extra key", () => {
    const extra = { ...pl, extra: "x" } as const;
    expectTypeOf<SameKeys<typeof en, typeof extra>>().toEqualTypeOf<false>();
  });
});

describe("HasPluralForms", () => {
  it("holds when the bundle has every listed form", () => {
    expectTypeOf<
      HasPluralForms<typeof en, typeof pl, "one" | "few" | "many" | "other">
    >().toEqualTypeOf<true>();
  });

  it("fails for a missing plural form", () => {
    const { items_few: _few, ...missing } = pl;
    expectTypeOf<HasPluralForms<typeof en, typeof missing, "few">>().toEqualTypeOf<false>();
  });

  it("fails for a missing nested plural form", () => {
    const nested = { ...pl, settings: { language: "Język", days_other: "dni" } } as const;
    expectTypeOf<HasPluralForms<typeof en, typeof nested, "few">>().toEqualTypeOf<false>();
  });
});
