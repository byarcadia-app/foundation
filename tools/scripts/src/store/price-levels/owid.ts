// The World Bank's price levels and income groups, as Our World in Data serves them in CSV: each
// territory's value of the edition the rule pins, read over the network by `bascripts store price-levels`.

import * as z from "zod/mini";

import { Refusal } from "#src/store/script.ts";

import type { Economy } from "./rule.ts";

/** `PA.NUS.PPPC.RF`: the price level ratio of the PPP conversion factor to the market rate, US = 1. */
export const LEVELS = {
  url: "https://ourworldindata.org/grapher/price-level-ratio-of-ppp-conversion-factor-gdp-to-market-exchange-rate.csv",
  column: "GDP price levels relative to the US",
};
/** The World Bank's income classification. */
export const INCOMES = {
  url: "https://ourworldindata.org/grapher/world-bank-income-groups.csv",
  column: "World Bank's income classification",
};

const HIGH_INCOME = "High-income countries";
const incomeSchema = z.enum([
  "Low-income countries",
  "Lower-middle-income countries",
  "Upper-middle-income countries",
  HIGH_INCOME,
]);
const levelSchema = z.coerce.number().check(z.positive());

// An App Store territory whose code Our World in Data writes another way.
const OWID_CODE = new Map([["XKS", "OWID_KOS"]]);

/** The fields of each line of `text`; a field in quotes may hold commas and doubled quotes. */
export function parseCsv(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line !== "")
    .map((line) => {
      const fields = [""];
      let quoted = false;
      for (let at = 0; at < line.length; at += 1) {
        const char = line.charAt(at);
        if (char === '"' && quoted && line.charAt(at + 1) === '"') {
          fields[fields.length - 1] += '"';
          at += 1;
        } else if (char === '"') {
          quoted = !quoted;
        } else if (char === "," && !quoted) {
          fields.push("");
        } else {
          fields[fields.length - 1] += char;
        }
      }
      return fields;
    });
}

/** Each code's value in `column` for exactly `year`, through `schema`; a code with an empty cell that year is left out. */
export function valuesOf<T>(
  rows: string[][],
  { column, year }: { column: string; year: number },
  schema: z.ZodMiniType<T>,
): Map<string, T> {
  const [header = [], ...body] = rows;
  const [codeAt, yearAt, valueAt] = ["Code", "Year", column].map((name) => header.indexOf(name));
  if (
    codeAt === undefined ||
    yearAt === undefined ||
    valueAt === undefined ||
    [codeAt, yearAt, valueAt].includes(-1)
  ) {
    throw new Refusal(`the CSV has no \`Code\`, \`Year\` and \`${column}\` columns`);
  }
  const values = new Map<string, T>();
  for (const row of body) {
    const [code, at, raw] = [row[codeAt], row[yearAt], row[valueAt]];
    if (!code || !raw || Number(at) !== year) {
      continue;
    }
    const value = schema.safeParse(raw);
    if (!value.success) {
      throw new Refusal(`${column}: ${code}'s ${year} value \`${raw}\` is not one the rule reads`);
    }
    values.set(code, value.data);
  }
  if (values.size === 0) {
    throw new Refusal(
      `${column} has no value for ${year}; pin a year the World Bank has published`,
    );
  }
  return values;
}

/** The economies of every code both series hold, by Our World in Data's code. */
export function economiesOf(
  levels: Map<string, number>,
  incomes: Map<string, string>,
): Map<string, Economy> {
  const economies = new Map<string, Economy>();
  for (const [code, level] of levels) {
    const income = incomes.get(code);
    if (income !== undefined) {
      economies.set(code, { level, highIncome: income === HIGH_INCOME });
    }
  }
  return economies;
}

/** The economy of an App Store territory, or undefined when a series lacks it. */
export function economyOf(economies: Map<string, Economy>, territory: string): Economy | undefined {
  return economies.get(OWID_CODE.get(territory) ?? territory);
}

async function readCsv(url: string): Promise<string[][]> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  } catch (error) {
    throw new Refusal(`${url}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!response.ok) {
    throw new Refusal(`${url} answered ${response.status}`);
  }
  return parseCsv(await response.text());
}

/** The economies of the pinned editions, read from Our World in Data. */
export async function readEconomies(years: {
  level: number;
  income: number;
}): Promise<Map<string, Economy>> {
  const [levels, incomes] = await Promise.all([readCsv(LEVELS.url), readCsv(INCOMES.url)]);
  return economiesOf(
    valuesOf(levels, { column: LEVELS.column, year: years.level }, levelSchema),
    valuesOf(incomes, { column: INCOMES.column, year: years.income }, incomeSchema),
  );
}
