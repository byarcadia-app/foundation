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
// A list item starts a text of its own; any other line goes on with the last.
const STARTS = /^\s*(?:[-*+•]|\d+[.)])\s/;

/** Every paragraph, heading, list item and table cell of `markdown`, its wrapped lines joined. */
export function textsOfMarkdown(markdown: string): Text[] {
  const texts: Text[] = [];
  let heading = "";
  let open: Text | undefined;
  for (const [index, quoted] of markdown.split(/\r?\n/).entries()) {
    const raw = quoted.replace(/^\s*(?:>\s?)+/, "");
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

const TOKEN =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`)|(?<word>[\w$]+)|(?<mark>[^\s\w$()])/g;

/** Every string in `source`, the code of an app config, under the property or constant it goes to. */
export function textsOfCode(source: string): Text[] {
  const tokens = [...source.matchAll(TOKEN)].flatMap(({ 0: raw, groups }) =>
    groups?.string === undefined && groups?.word === undefined && groups?.mark === undefined
      ? []
      : [{ raw, quoted: groups.string !== undefined, mark: groups.mark !== undefined }],
  );
  const texts: Text[] = [];
  let key = "";
  for (const [index, { raw, quoted, mark }] of tokens.entries()) {
    const before = tokens[index - 1]?.raw;
    const after = tokens[index + 1]?.raw;
    const value = quoted ? raw.slice(1, -1).replaceAll(/\\(["'`\\])/g, "$1") : raw;
    // In `a ? "b" : "c"` the string before the colon is a value, and in `const a: string =` the
    // word before the equals sign is a type.
    const named =
      (after === ":" && before !== "?") || (after === "=" && before !== ":") || before === "const";
    if (!mark && named) {
      key = value;
    } else if (quoted) {
      const last = texts.at(-1);
      if (last !== undefined && before === "+" && tokens[index - 2]?.quoted === true) {
        last.text += value;
      } else {
        texts.push({ key, text: value });
      }
    }
  }
  return texts;
}
