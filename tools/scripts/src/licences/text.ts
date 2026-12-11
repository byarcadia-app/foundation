// The placeholder lines of a licence template, such as Apache's "Copyright {yyyy} {name of owner}".
const TEMPLATE_HOLDER = /yyyy|<year>|copyright (owner|holder)|^(and|notice|holders?)\b/i;

/** A text with Unix line ends and no BOM or surrounding blank lines. */
export function cleanText(text: string): string {
  return text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").trim();
}

/** The first filled copyright line of a licence text, without "Copyright", "(c)" or "©". */
export function copyrightHolder(text: string): string | null {
  for (const line of text.split("\n")) {
    // A bare "(c)" opens a list item as often as a notice, so it counts only before a year.
    const match =
      /^\s*(?:Copyright|COPYRIGHT)\b\s*(.*)$/.exec(line) ??
      /^\s*(?:\(c\)|\(C\)|©)\s*(\d.*)$/.exec(line);
    const found = match?.[1];
    if (found === undefined) {
      continue;
    }
    const holder = found
      .replace(/(\(c\)|©)\s*/gi, "")
      .replace(/<+[^>]*>+|\(https?:[^)]*\)|\([^)]*@[^)]*\)|\S+@\S+|[[\]{}]/g, "")
      .replace(/\s{2,}/g, " ")
      .replace(/\s+([;,])/g, "$1")
      .replace(/\s*all rights reserved\.?\s*$/i, "")
      .replace(/[\s,]+$/, "")
      .trim();
    if (holder !== "" && !TEMPLATE_HOLDER.test(holder)) {
      return holder;
    }
  }
  return null;
}
