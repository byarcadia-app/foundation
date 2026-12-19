import type { Breadcrumb, ErrorEvent } from "@sentry/react-native";

// Drizzle's async path writes `Failed query: <sql>\nparams: <values>`, and the values are what a
// person wrote.
const PARAMS = "\nparams:";

function withoutParams(text: string): string {
  const start = text.indexOf(PARAMS);
  return start === -1 ? text : text.slice(0, start);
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
      exception.value = withoutParams(exception.value);
    }
  }

  if (event.message !== undefined) {
    event.message = withoutParams(event.message);
  }

  delete event.extra;

  if (event.breadcrumbs !== undefined) {
    event.breadcrumbs = event.breadcrumbs.filter((breadcrumb) =>
      keepsBreadcrumb(breadcrumb, keptCategories),
    );
  }

  return event;
}
