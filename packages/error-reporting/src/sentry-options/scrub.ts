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

function withoutParams(text: string): string {
  const start = text.indexOf(PARAMS);
  return start === -1 ? text : text.slice(0, start);
}

function scrubText(text: string): string {
  return withoutParams(text).replace(FILE_PATH, `$1${FILE_PLACEHOLDER}`);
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
