import type { Breadcrumb, ErrorEvent } from "@sentry/react-native";

// Drizzle's async path writes `Failed query: <sql>\nparams: <values>`, and the values are what a
// person wrote.
const PARAMS = "\nparams:";

// A native file error quotes the path, and an app's file name can carry what a person wrote. The
// directories stay; the last segment, which may hold spaces, runs to a quote, the end of the line or
// the next path.
const FILE_PATH =
  /((?:file:\/\/|\/private\/var\/|\/var\/mobile\/|\/data\/user\/|\/data\/data\/|\/storage\/|\/sdcard\/|\/Users\/)[^\s"'`]*\/)(?:(?!file:\/\/|\s\/)[^\n"'`])*/g;
const FILE_PLACEHOLDER = "<file>";

// A Cocoa message quotes a file, a folder or a volume by its name, with no path, in the marks of the
// app's language. Straight quotes stay out of the list: an error of the code names its own parts in them.
const MARKS = "“”„‟«»「」״";
const UNMARKED = `[^${MARKS}]*`;
const PAIR = `(?:“${UNMARKED}”|„${UNMARKED}[“”‟]|«${UNMARKED}»|「${UNMARKED}」)`;
const EACH_PAIR = new RegExp(PAIR, "g");
const ONLY_PAIRS = new RegExp(`^${UNMARKED}(?:${PAIR}${UNMARKED})*$`);
const EVEN_MARKS = new RegExp(`^${UNMARKED}(?:[${MARKS}]${UNMARKED}[${MARKS}]${UNMARKED})*$`);
const FIRST_TO_LAST_MARK = new RegExp(`([${MARKS}]).*([${MARKS}])`, "s");
const FIRST_MARK_ON = new RegExp(`([${MARKS}]).*`, "s");
// Korean marks. The closing one is also the apostrophe, so it counts only after an opening one.
const SINGLE_MARKS = /‘(?:.*’|.*)/s;

function withoutParams(text: string): string {
  const start = text.indexOf(PARAMS);
  return start === -1 ? text : text.slice(0, start);
}

// A name may hold quote marks of its own. Where they leave open which mark closes the name, the text
// between two names goes with them, and after an odd mark the rest of the text does.
function withoutQuotedNames(text: string): string {
  if (ONLY_PAIRS.test(text)) {
    return text.replace(EACH_PAIR, (pair) => `${pair.at(0)}${FILE_PLACEHOLDER}${pair.at(-1)}`);
  }
  return EVEN_MARKS.test(text)
    ? text.replace(FIRST_TO_LAST_MARK, `$1${FILE_PLACEHOLDER}$2`)
    : text.replace(FIRST_MARK_ON, `$1${FILE_PLACEHOLDER}`);
}

function scrubText(text: string): string {
  const withoutPaths = withoutParams(text).replace(FILE_PATH, `$1${FILE_PLACEHOLDER}`);
  return withoutQuotedNames(withoutPaths).replace(SINGLE_MARKS, `‘${FILE_PLACEHOLDER}’`);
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

  if (event.breadcrumbs !== undefined) {
    event.breadcrumbs = event.breadcrumbs.filter((breadcrumb) =>
      keepsBreadcrumb(breadcrumb, keptCategories),
    );
  }

  return event;
}
