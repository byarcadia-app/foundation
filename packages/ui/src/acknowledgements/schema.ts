import * as z from "zod/mini";

/** One work that ships inside the app, such as a package, a font or a data file, with its licence. */
export type Acknowledgement = {
  name: string;
  /** Empty for a work that ships as a file, such as a city database. */
  versions: string[];
  /** The SPDX expression, such as `MIT` or `(MIT OR Apache-2.0)`. */
  licence: string;
  /** The copyright line of the text, without "Copyright"; `null` when the work names nobody. */
  holder: string | null;
  /** The index of the work's full text in `texts`. */
  text: number;
  /** The work ships no licence file, so its text is the licence's standard one. */
  standard: boolean;
};

/** The app's `licences.json`, as `bascripts licences` writes it: every work, and the texts they share. */
export type Acknowledgements = {
  works: Acknowledgement[];
  texts: string[];
};

const workSchema = z.object({
  name: z.string(),
  versions: z.array(z.string()),
  licence: z.string(),
  holder: z.nullable(z.string()),
  text: z.int().check(z.nonnegative()),
  standard: z.boolean(),
});

/** Parses `licences.json`; it refuses a work whose `text` points past `texts`. */
export const acknowledgementsSchema: z.ZodMiniType<Acknowledgements, Acknowledgements> = z
  .object({ works: z.array(workSchema), texts: z.array(z.string()) })
  .check(
    z.refine(
      ({ works, texts }) => works.every((work) => work.text < texts.length),
      "a work's text is not in texts",
    ),
  );
