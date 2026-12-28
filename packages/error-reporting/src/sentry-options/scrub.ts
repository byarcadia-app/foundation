import type { Breadcrumb, ErrorEvent } from "@sentry/react-native";

// Drizzle's async path writes `Failed query: <sql>\nparams: <values>`, and the values are what a
// person wrote.
const PARAMS = "\nparams:";

// A native file error quotes the path, and an app's file name can carry what a person wrote. The
// directories stay; the last segment, which may hold spaces and an apostrophe inside a word, runs to a
// quote, the end of the line or the next path.
const FILE_PATH =
  /((?:file:\/\/|\/private\/var\/|\/var\/mobile\/|\/data\/user\/|\/data\/data\/|\/storage\/|\/sdcard\/|\/Users\/)[^\s"'`]*\/)(?:(?!file:\/\/|\s\/)(?:[^\n"'`]|'(?=[^\s!-/:-@[-`{-~])))*/g;
const FILE_PLACEHOLDER = "<file>";

// A Cocoa message quotes a file, a folder or a volume by its name, with no path, in the marks of the
// app's language. Straight quotes stay out of the list: an error of the code names its own parts in them.
const QUOTE_MARK = /[“”„‟«»「」״]/g;
// Both match the marks of a text alone, in their order. One pair, over and over, quotes one name each.
const PAIR_AFTER_PAIR = /^(?:(?:“”)+|(?:„”)+|(?:„“)+|(?:«»)+|(?:「」)+)$/;
const LAST_CLOSES_FIRST = /^(?:“.*”|„.*[”“‟]|«.*»|».*«|「.*」|”.*”|״.*״)$/;

type Span = { start: number; end: number };

function withoutParams(text: string): string {
  const start = text.indexOf(PARAMS);
  return start === -1 ? text : text.slice(0, start);
}

function fileNamesInPaths(text: string): Span[] {
  return [...text.matchAll(FILE_PATH)].map(({ 0: path, 1: directories = "", index }) => ({
    start: index + directories.length,
    end: index + path.length,
  }));
}

// A name may hold quote marks of its own. Where they leave open which mark closes the name, the span
// runs to the last mark, or to the end of the text when that mark may open a name cut short.
function quotedNames(text: string): Span[] {
  const marks = [...text.matchAll(QUOTE_MARK)];
  const order = marks.map(([mark]) => mark).join("");
  const positions = marks.map(({ index }) => index);
  const [first] = positions;
  if (first === undefined) {
    return [];
  }
  if (PAIR_AFTER_PAIR.test(order)) {
    return positions.flatMap((open, i) =>
      i % 2 === 0 ? [{ start: open + 1, end: positions[i + 1] ?? text.length }] : [],
    );
  }
  const closed = positions.length % 2 === 0 && LAST_CLOSES_FIRST.test(order);
  return [{ start: first + 1, end: (closed ? positions.at(-1) : undefined) ?? text.length }];
}

// Korean marks. The closing one is also the apostrophe, so it counts only after an opening one.
function namesInSingleMarks(text: string): Span[] {
  const open = text.indexOf("‘");
  if (open === -1) {
    return [];
  }
  const close = text.lastIndexOf("’");
  return [{ start: open + 1, end: close > text.lastIndexOf("‘") ? close : text.length }];
}

// Each kind of name is found in the text as it came, as the scrub of one could hide a mark of another.
function scrubText(original: string): string {
  const text = withoutParams(original);
  const spans = [
    ...fileNamesInPaths(text),
    ...quotedNames(text),
    ...namesInSingleMarks(text),
    // `sort`, not `toSorted`: ES2022 is the ceiling (ADR 0003).
  ].sort((a, b) => a.start - b.start);

  let scrubbed = "";
  let end = -1;
  for (const span of spans) {
    if (span.start > end) {
      scrubbed += text.slice(Math.max(end, 0), span.start) + FILE_PLACEHOLDER;
    }
    end = Math.max(end, span.end);
  }
  return scrubbed + text.slice(Math.max(end, 0));
}

export function keepsBreadcrumb(
  { category }: Breadcrumb,
  keptCategories: ReadonlySet<string>,
): boolean {
  return category !== undefined && keptCategories.has(category);
}

export function scrubEvent(event: ErrorEvent, keptCategories: ReadonlySet<string>): ErrorEvent {
  for (const exception of event.exception?.values ?? []) {
    if (exception.value !== undefined) {
      exception.value = scrubText(exception.value);
    }
  }

  if (event.message !== undefined) {
    event.message = scrubText(event.message);
  }

  delete event.extra;

  // Each stays the same from report to report, and so ties together the reports of one person.
  delete event.contexts?.app?.device_app_hash;
  delete event.contexts?.device?.id;

  if (event.breadcrumbs !== undefined) {
    event.breadcrumbs = event.breadcrumbs.filter((breadcrumb) =>
      keepsBreadcrumb(breadcrumb, keptCategories),
    );
  }

  return event;
}
