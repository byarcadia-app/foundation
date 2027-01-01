import * as z from "zod/mini";

/** One text, and where it stands in its file. */
export type Text = {
  /** The dotted key of a value, or the heading a markdown text stands under. */
  key: string;
  text: string;
  /** The line a markdown text starts on, from 1. */
  line?: number;
};

/** What a JSON file or a dictionary of texts holds. */
export type Values =
  | string
  | number
  | boolean
  | null
  | readonly Values[]
  | { readonly [key: string]: Values };

const under = (entries: Record<string, Text[]>): Text[] =>
  Object.entries(entries).flatMap(([name, texts]) =>
    texts.map(({ key, text }) => ({ key: key === "" ? name : `${name}.${key}`, text })),
  );

/** Reads a parsed JSON file into every string it holds. */
export const textsSchema: z.ZodMiniType<Text[]> = z.lazy(() =>
  z.union([
    z.pipe(
      z.string(),
      z.transform((text: string): Text[] => [{ key: "", text }]),
    ),
    z.pipe(z.record(z.string(), textsSchema), z.transform(under)),
    z.pipe(
      z.array(textsSchema),
      z.transform((items: Text[][]) => under(Object.fromEntries(items.entries()))),
    ),
    z.pipe(
      z.nullable(z.union([z.number(), z.boolean()])),
      z.transform((): Text[] => []),
    ),
  ]),
);

/** Every string in `value`, a parsed JSON file or a dictionary, under its dotted key. */
export function textsOf(value: Values): Text[] {
  return textsSchema.parse(value);
}

const HEADING = /^#{1,6}\s+(.*?)\s*#*$/;
// A list item, a quote or a table row starts a text of its own; any other line goes on with the last.
const STARTS = /^\s*(?:[-*+•]\s|\d+[.)]\s|>|\|)/;

/** Every paragraph, heading, list item and table cell of `markdown`, its wrapped lines joined. */
export function textsOfMarkdown(markdown: string): Text[] {
  const texts: Text[] = [];
  let heading = "";
  let open: Text | undefined;
  for (const [index, raw] of markdown.split(/\r?\n/).entries()) {
    const line = index + 1;
    const title = HEADING.exec(raw)?.[1];
    if (title !== undefined) {
      heading = title;
      open = undefined;
      texts.push({ key: heading, text: title, line });
    } else if (/^\s*(?:```.*|~~~.*)?$/.test(raw)) {
      open = undefined;
    } else if (/^\s*\|/.test(raw)) {
      open = undefined;
      const cells = raw.split("|").map((cell) => cell.trim());
      texts.push(...cells.filter(Boolean).map((text) => ({ key: heading, text, line })));
    } else if (open === undefined || STARTS.test(raw)) {
      open = { key: heading, text: raw.trim(), line };
      texts.push(open);
    } else {
      open.text += ` ${raw.trim()}`;
    }
  }
  return texts;
}

const QUOTED = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|` + "`(?:[^`\\\\]|\\\\.)*`";
const NAMED = new RegExp(
  String.raw`(?:([\w$]+)|["']([\w.-]+)["'])\s*[:=]\s*((?:${QUOTED})(?:\s*\+\s*(?:${QUOTED}))*)`,
  "g",
);

/** Every string `source`, the code of an app config, gives a property or a constant, by its name. */
export function textsOfCode(source: string): Text[] {
  return [...source.matchAll(NAMED)].map(([, bare, quoted, value = ""]) => ({
    key: bare ?? quoted ?? "",
    text: [...value.matchAll(new RegExp(QUOTED, "g"))]
      .map(([literal]) => literal.slice(1, -1).replaceAll(/\\(["'`\\])/g, "$1"))
      .join(""),
  }));
}
